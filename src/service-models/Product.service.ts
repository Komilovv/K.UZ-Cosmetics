import { Types } from "mongoose";
import { shapeIntoMongooseObjectId } from "../libs/config";
import { ProductStatus } from "../libs/enums/product.enum";
import Errors, { HttpCode, Message } from "../libs/Errors";
import { T } from "../libs/types/common";
import { Product, ProductInput, ProductInquiry, ProductUpdateInput } from "../libs/types/product";
import ProductSchema from "../schema-models/Product.schema";
import { ViewInput } from "../libs/types/view";
import { ViewGroup } from "../libs/enums/view.enum";
import ViewService from "./View.service";

class ProductService {
    private readonly productSchema;
    public viewService;
    constructor() {
        this.productSchema = ProductSchema;
        this.viewService = new ViewService()
    } 

    // SPA
    public async getProducts(inquiry: ProductInquiry): Promise<Product[]> {
        const match: T = {productStatus: ProductStatus.ACTIVE};
        
        if (inquiry.productCategory) {
            match.productCategory = inquiry.productCategory;
        }
        if (inquiry.search) {
            // Max 100 characters, and regex characters are matched literally
            const search = inquiry.search.slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            match.productName = { $regex: new RegExp(search, "i")};
        }

        const sort: T = 
            inquiry.order === "productPrice"
            ? { [inquiry.order]: 1 }
            : { [inquiry.order]: -1};

        const result = await this.productSchema
            .aggregate([
                {$match: match}, // pipline lar orqali complex query creation
                {$sort: sort},
                {$skip: (inquiry.page * 1 - 1) * inquiry.limit},
                {$limit: inquiry.limit * 1}, // 1 ga ko'paytirishdan nima ma'no?
            ])
            .exec();
        if (!result) throw new Errors(HttpCode.NOT_FOUND, Message.NO_DATA_FOUND);

        return result;
    }

    public async getProduct(memberId: Types.ObjectId | null, id: string | string []):
        Promise<Product | null> {
            const productId = shapeIntoMongooseObjectId(id);

            let result = await this.productSchema
              .findOne({_id: productId, productStatus: ProductStatus.ACTIVE})
              .exec();

            if (!result) throw new Errors(HttpCode.NOT_FOUND, Message.NO_DATA_FOUND);

            if (memberId) {
                // check existance
                const input: ViewInput = {
                    memberId: memberId,
                    viewRefId: productId,
                    viewGroup: ViewGroup.PRODUCT,
                }
                const existView = await this.viewService.checkViewExistance(input);
                // insert view 
                console.log("exist:", !! existView);
                if(!existView) {
                    console.log("Planning to insert new view");
                    await this.viewService.insertMemberView(input);
                // increase counts
                result = await this.productSchema
                    .findByIdAndUpdate(
                        productId,
                        {$inc: { productViews: +1 }},
                        {new: true}
                    )
                    .exec()
                if (!result) throw new Errors(HttpCode.NOT_FOUND, Message.NO_DATA_FOUND);              
                }
            }

            return result;
        }

    // SSR
    public async getAllProducts(): Promise<Product[]> {
        const result = await this.productSchema.find().exec();
        if (!result) {
            throw new Errors(HttpCode.NOT_FOUND, Message.NO_DATA_FOUND);
        }
        return result;
    }

    public async createNewProduct(input: ProductInput) : Promise<Product> {
        try{
            return await this.productSchema.create(input);
        } catch(err) {
            console.error("Error, createNewProduct:", err);
            throw new Errors(HttpCode.BAD_REQUEST, Message.CREATE_FAILED);
        }
    }

    public async updateChosenProduct(id: string | string[], input: ProductUpdateInput): Promise<Product> {
        id = shapeIntoMongooseObjectId(id);
        // Allow-list: views, images and other fields cannot be set here
        const allowed = [
            "productStatus",
            "productCategory",
            "productName",
            "productPrice",
            "productLeftCount",
            "productDesc",
        ] as const;
        const update: T = {};
        for (const key of allowed) {
            if (input[key] !== undefined) update[key] = input[key];
        }

        const result = await this.productSchema
            .findByIdAndUpdate({ _id: id }, update, { new: true, runValidators: true })
            .exec();
        if (!result) {
            throw new Errors(HttpCode.NOT_MODIFIED, Message.UPDATE_FAILED);
        }
        return result;
    }
}

export default ProductService;