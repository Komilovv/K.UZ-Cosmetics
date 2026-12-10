import Errors, { HttpCode, Message } from "../libs/Errors";
import { View, ViewInput } from "../libs/types/view";
import ViewSchema from "../schema-models/View.schema";

class ViewService {
    private readonly viewSchema;

    constructor () {
        this.viewSchema = ViewSchema;
    }

    public async checkViewExistance(input: ViewInput): Promise<View | null> {
        return await this.viewSchema
        .findOne({memberId: input.memberId, viewRefId: input.viewRefId})
        .lean<View>()
        .exec();
    }

    public async insertMemberView(input: ViewInput): Promise<View> {
        try {
            return await this.viewSchema.create(input);
        } catch (err) {
            console.log("Error on model: insertMemberView:", err);
            throw new Errors(HttpCode.BAD_REQUEST, Message.CREATE_FAILED);
        }

    }
}

export default ViewService;