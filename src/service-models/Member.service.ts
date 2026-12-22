import { isFilledString, shapeIntoMongooseObjectId } from "../libs/config";
import { MemberStatus, MemberType } from "../libs/enums/member.enum";
import Errors, { HttpCode, Message } from "../libs/Errors";
import { LoginInput, Member, MemberInput, MemberUpdateInput } from "../libs/types/member";
import MemberSchema from "../schema-models/Member.schema";
import * as bcrypt from "bcryptjs";
import { T } from "../libs/types/common";

class MemberService {
    private readonly memberSchema;

    constructor() {
        this.memberSchema = MemberSchema;
    }
    // SPA

    public async signup(input: MemberInput): Promise<Member> {
        this.checkSignupInput(input);
        const salt = await bcrypt.genSalt();
        input.memberPassword = await bcrypt.hash(input.memberPassword, salt);

        try{
            const result = await this.memberSchema.create(input);
            result.memberPassword = "";
            return result.toJSON();
        } catch(err) {
            console.error(err);
            throw new Errors(HttpCode.BAD_REQUEST, Message.USED_NICK_PHONE);
        }
    } 

    public async login(input: LoginInput): Promise<Member> {
        this.checkLoginInput(input);
        const member = await this.memberSchema
            .findOne(
                {
                    memberNick: input.memberNick,
                    memberStatus: {$ne: MemberStatus.DELETE}
                },
                {memberNick: 1, memberPassword: 1, memberStatus: 1}
            )
            .exec();

        if(!member) throw new Errors(HttpCode.NOT_FOUND, Message.NO_MEMBER_NICK);

        else if (member.memberStatus === MemberStatus.BLOCK) {
            throw new Errors(HttpCode.FORBIDDEN, Message.BLOCKED_USER);
        }
        const isMatch = await bcrypt.compare(input.memberPassword, member.memberPassword);
        if(!isMatch) throw new Errors(HttpCode.UNAUTHORIZED, Message.WRONG_PASSWORD);

        return await this.memberSchema
            .findById(member._id)
            .orFail(new Errors(HttpCode.NOT_FOUND, Message.NO_MEMBER_NICK))
            .lean() // tells Mongoose to return plain JavaScript objects instead of full Mongoose documents.
            .exec();
    }

    // public async getMemberDetail (member: Member): Promise<Member> {
    //     const memberId = shapeIntoMongooseObjectId(member._id);
    //     const result = await this.memberSchema
    //         .findOne({ _id: memberId, memberStatus: MemberStatus.ACTIVE })
    //         .exec();

    //     if(!result) throw new Errors(HttpCode.NOT_FOUND, Message.NO_DATA_FOUND);

    //     return result;
    // }

    public async updateMember(
        member: Member,
        input: MemberUpdateInput
    ): Promise<Member> {
        const memberId = shapeIntoMongooseObjectId(member._id);
        const result = await this.memberSchema
            .findOneAndUpdate({_id: memberId}, input, { new: true })
            .exec();
        if (!result) throw new Errors(HttpCode.NOT_FOUND, Message.UPDATE_FAILED);

        return result; 
    }

    public async getTopUsers (): Promise<Pick<Member, "_id" | "memberNick" | "memberImage" | "memberPoints">[]> {
        const result = await this.memberSchema
            .find(
                {
                    memberStatus: MemberStatus.ACTIVE,
                    memberPoints: {$gte: 1},
                },
                // Public list: only what the page needs
                { memberNick: 1, memberImage: 1, memberPoints: 1 }
            )
            .sort({ memberPoints: -1 })
            .limit(4)
            .exec();

        if(!result) throw new Errors(HttpCode.NOT_FOUND, Message.NO_DATA_FOUND);
  
        return result;
    }

    // Fresh member from the database, only if ACTIVE (and of the given type)
    public async getActiveMember(memberId: any, memberType?: MemberType): Promise<Member | null> {
        const match: T = {
            _id: shapeIntoMongooseObjectId(memberId),
            memberStatus: MemberStatus.ACTIVE,
        };
        if (memberType) match.memberType = memberType;

        return await this.memberSchema.findOne(match).lean<Member>().exec();
    }

    public async addUserPoint(member: Member, point: number): Promise<Member> {
        const memberId = shapeIntoMongooseObjectId(member._id);
        return await this.memberSchema
            .findOneAndUpdate(
                {_id: memberId, memberType: MemberType.USER, memberStatus: MemberStatus.ACTIVE},
                {$inc: {memberPoints: point}},
                {new: true}
            )
            .orFail(new Errors(HttpCode.NOT_FOUND, Message.NO_DATA_FOUND))
            .exec();
    }

// SSR
    public async processSignup (input: MemberInput): Promise<Member> {
        this.checkSignupInput(input);
        const exist = await this.memberSchema
            .findOne({memberType: MemberType.SHOP})
            .exec();
        if(exist) throw new Errors(HttpCode.BAD_REQUEST, Message.CREATE_FAILED);
        const salt = await bcrypt.genSalt();
        input.memberPassword = await bcrypt.hash(input.memberPassword, salt);

        try {
            const result = await this.memberSchema.create(input);
            result.memberPassword = "";

            return result;

        } catch (err) {
            console.log(err);
            throw new Errors(HttpCode.BAD_REQUEST, Message.CREATE_FAILED);
        }
        
    }

    public async processLogin (input: LoginInput): Promise<Member> {
        this.checkLoginInput(input);
        const member = await this.memberSchema
            .findOne(
                {memberNick: input.memberNick, memberType: MemberType.SHOP},
                {memberNick: 1, memberPassword: 1, memberStatus: 1})
            .exec();

        if(!member) throw new Errors(HttpCode.NOT_FOUND, Message.NO_MEMBER_NICK);
        const isMatch = await bcrypt.compare(input.memberPassword, member.memberPassword);

        if(!isMatch) {
            throw new Errors(HttpCode.UNAUTHORIZED, Message.WRONG_PASSWORD);
        }
        // Only an ACTIVE shop may enter the admin panel
        if (member.memberStatus !== MemberStatus.ACTIVE)
            throw new Errors(HttpCode.FORBIDDEN, Message.BLOCKED_USER);
        const result = await this.memberSchema.findById(member._id).exec();

        if (!result) throw new Errors(HttpCode.NOT_FOUND, Message.NO_MEMBER_NICK);

        return result;
    }

    public async getUsers(): Promise<Member[]> {
        const result = await this.memberSchema
            .find({memberType: MemberType.USER})
            .exec();

        if(!result) throw new Errors(HttpCode.NOT_FOUND, Message.NO_DATA_FOUND);

        return result;
    }

    public async updateUser(input: MemberUpdateInput): Promise<Member> {
        input._id = shapeIntoMongooseObjectId(input._id);
        // Allow-list: the admin may change only the status
        const update: T = {};
        if (input.memberStatus !== undefined) update.memberStatus = input.memberStatus;

        const result = await this.memberSchema
            .findByIdAndUpdate({_id: input._id}, update, {new: true, runValidators: true})
            .exec();
        
        if(!result) throw new Errors(HttpCode.NOT_MODIFIED, Message.UPDATE_FAILED);

        return result;
    }

    // Input checks: these fields must be non-empty strings
    private checkLoginInput(input: LoginInput): void {
        if (!isFilledString(input.memberNick) || !isFilledString(input.memberPassword))
            throw new Errors(HttpCode.BAD_REQUEST, Message.WRONG_INPUT);
    }

    private checkSignupInput(input: MemberInput): void {
        if (
            !isFilledString(input.memberNick) ||
            !isFilledString(input.memberPhone) ||
            !isFilledString(input.memberPassword)
        )
            throw new Errors(HttpCode.BAD_REQUEST, Message.WRONG_INPUT);
    }
}

export default MemberService;