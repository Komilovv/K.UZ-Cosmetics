import { isObjectIdString, shapeIntoMongooseObjectId } from "../libs/config";
import { OrderStatus } from "../libs/enums/order.enum";
import Errors, { HttpCode, Message } from "../libs/Errors";
import { Member } from "../libs/types/member";
import { Order, OrderInquiry, OrderItemInput, OrderUpdateInput } from "../libs/types/order";
import OrderSchema from "../schema-models/Order.schema";
import OrderItemSchema from "../schema-models/OrderItem.schema";
import ProductSchema from "../schema-models/Product.schema";
import { ProductStatus } from "../libs/enums/product.enum";
import { Types } from "mongoose";
import MemberService from "./Member.service";
class OrderService {
    private readonly orderSchema;
    private readonly orderItemSchema;
    private readonly productSchema;
    private readonly memberService;

    constructor() {
        this.orderSchema = OrderSchema;
        this.orderItemSchema = OrderItemSchema;
        this.productSchema = ProductSchema;
        this.memberService = new MemberService();
    }

    public async createOrder(member: Member, input: OrderItemInput[]):
     Promise<Order> {
        const memberId = shapeIntoMongooseObjectId(member._id);
        const orderItems = await this.shapeOrderItems(input);
        const amount = orderItems.reduce((accumulator: number, item: OrderItemInput) => {
            return accumulator + item.itemPrice * item.itemQuantity;
        }, 0);
        const delivery = amount < 50000 ? 3000 : 0;

        try {
            const newOrder: Order = await this.orderSchema.create({
                orderTotal: amount+ delivery,
                orderDelivery: delivery,
                memberId: memberId,
            });

            const orderId = newOrder._id;
            await this.recordOrderItem(orderId, orderItems);

            return newOrder;
        } catch(err) {
            console.log("Error in model: createOrder:", err);
            throw new Errors(HttpCode.BAD_REQUEST, Message.CREATE_FAILED);
        }
    }

    // Price is taken from the database, never from the client
    private async shapeOrderItems(input: OrderItemInput[]): Promise<OrderItemInput[]> {
        if (!Array.isArray(input) || !input.length)
            throw new Errors(HttpCode.BAD_REQUEST, Message.CREATE_FAILED);

        return await Promise.all(input.map(async (item: OrderItemInput) => {
            if (!Number.isInteger(item.itemQuantity) || item.itemQuantity < 1)
                throw new Errors(HttpCode.BAD_REQUEST, Message.CREATE_FAILED);
            // Only a real ObjectId string, never an object like {$ne: null}
            if (!isObjectIdString(item.productId))
                throw new Errors(HttpCode.BAD_REQUEST, Message.CREATE_FAILED);

            const productId = shapeIntoMongooseObjectId(item.productId);
            const product = await this.productSchema
                .findOne({ _id: productId, productStatus: ProductStatus.ACTIVE })
                .exec();
            if (!product) throw new Errors(HttpCode.NOT_FOUND, Message.NO_DATA_FOUND);

            return {
                productId: productId,
                itemQuantity: item.itemQuantity,
                itemPrice: product.productPrice,
            };
        }));
    }

    private async recordOrderItem(
        orderId: Types.ObjectId,
        input: OrderItemInput[]
    ) : Promise<void> {
        const promisedList = input.map(async (item:OrderItemInput) => {
            item.orderId = orderId;
            item.productId = shapeIntoMongooseObjectId(item.productId);
            await this.orderItemSchema.create(item);
            return "Inserted";
        });

        const orderItemState = await Promise.all(promisedList);
    }
    
    public async getMyOrders(
        member: Member,
        inquiry: OrderInquiry
    ) : Promise<Order[]> {
        const memberId = shapeIntoMongooseObjectId(member._id);
        const matches = {memberId: memberId, orderStatus: inquiry.orderStatus};

        const result = await this.orderSchema
            .aggregate([
                {$match: matches},
                {$sort: {updatedAt: -1}},
                {$skip: (inquiry.page -1) * inquiry.limit},
                {$limit: inquiry.limit},
                {
                    $lookup: {
                        from: "orderitems",
                        localField: "_id",
                        foreignField: "orderId",
                        as: "orderItems"
                    }
                },
                {
                    $lookup: {
                        from: "products",
                        localField: "orderItems.productId",
                        foreignField: "_id",
                        as: "productData"
                    }
                }
            ])
            .exec();
        if(!result) throw new Errors(HttpCode.NOT_FOUND, Message.NO_DATA_FOUND);
        console.log(result);
        return result;
    }

        // Takes stock when an order is paid; gives it back if any item is short
    private async takeStock(orderId: Types.ObjectId): Promise<void> {
        const items = await this.orderItemSchema.find({ orderId: orderId }).exec();
        const taken: typeof items = [];

        for (const item of items) {
            const updated = await this.productSchema
                .findOneAndUpdate(
                    { _id: item.productId, productLeftCount: { $gte: item.itemQuantity } },
                    { $inc: { productLeftCount: -item.itemQuantity } }
                ).exec();

            if (!updated) {
                for (const done of taken) {
                    await this.productSchema
                        .updateOne({ _id: done.productId }, { $inc: { productLeftCount: done.itemQuantity } })
                        .exec();
                }
                throw new Errors(HttpCode.BAD_REQUEST, Message.NOT_ENOUGH_STOCK);
            }
            taken.push(item);
        }
    }

    public async updateOrder(member: Member, input: OrderUpdateInput): Promise<Order> {
        // Only a real ObjectId string, never an object like {$ne: null}
        if (!isObjectIdString(input.orderId))
            throw new Errors(HttpCode.BAD_REQUEST, Message.UPDATE_FAILED);

        const memberId = shapeIntoMongooseObjectId(member._id),
            orderId = shapeIntoMongooseObjectId(input.orderId),
            orderStatus = input.orderStatus;

        // PAUSE -> PROCESS -> FINISH, only a paused order can be deleted
        const previousStatus: Partial<Record<OrderStatus, OrderStatus>> = {
            [OrderStatus.PROCESS]: OrderStatus.PAUSE,
            [OrderStatus.FINISH]: OrderStatus.PROCESS,
            [OrderStatus.DELETE]: OrderStatus.PAUSE,
        };
        const from = previousStatus[orderStatus];
        if (!from) throw new Errors(HttpCode.BAD_REQUEST, Message.UPDATE_FAILED);

        // One atomic step that includes the old status:
        // if two requests come at once, only one of them gets the order
        const result = await this.orderSchema
            .findOneAndUpdate(
                { memberId: memberId, _id: orderId, orderStatus: from },
                { orderStatus: orderStatus },
                { new: true }
            ).exec();
        if (!result) throw new Errors(HttpCode.BAD_REQUEST, Message.UPDATE_FAILED);

        if(orderStatus === OrderStatus.PROCESS) {
            // Only the request that won the status change takes stock
            // Use the id of the order we actually changed, not the request value
            try {
                await this.takeStock(result._id);
            } catch (err) {
                // Stock is short: put the order back to PAUSE
                await this.orderSchema
                    .updateOne(
                        { _id: result._id, orderStatus: OrderStatus.PROCESS },
                        { orderStatus: OrderStatus.PAUSE }
                    ).exec();
                throw err instanceof Errors
                    ? err
                    : new Errors(HttpCode.BAD_REQUEST, Message.NOT_ENOUGH_STOCK);
            }
            await this.memberService.addUserPoint(member, 1)
        }

        return result;
        
    }
}

export default OrderService;

// REVIEW ALL THE LOGICS OF THIS SERVICE CLASS