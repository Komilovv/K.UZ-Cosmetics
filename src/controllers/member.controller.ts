import {T} from "../libs/types/common";
import {NextFunction, Request, Response} from "express";
import { ExtendedRequest, LoginInput, MemberInput, MemberUpdateInput } from "../libs/types/member";
import { MemberType } from "../libs/enums/member.enum"; // maybe no need for that line
import MemberService from "../service-models/Member.service";
import Errors, { HttpCode, Message } from "../libs/Errors";
import AuthService from "../service-models/Auth.service";
import { AUTH_TIMER } from "../libs/config";

const memberService = new MemberService();
const authService = new AuthService();

const memberController: T = {};

// memberController.getShop = async (req: Request, res: Response) => {
// } Do I need this method??? - I think No.

memberController.signup = async (req: Request, res: Response) => {
    try {
        console.log("signup")
        // Copy only allowed fields: clients must not set points, status or type
        const { memberNick, memberPhone, memberPassword, memberAddress, memberDesc } = req.body;
        const input: MemberInput = { memberNick, memberPhone, memberPassword, memberAddress, memberDesc };
        input.memberType = MemberType.USER;
        const result = await memberService.signup(input);
        const token = await authService.createToken(result);

        res.cookie("accessToken", token, {maxAge: AUTH_TIMER * 3600 * 1000,
            httpOnly: false,
        });
        res.status(HttpCode.CREATED).json({ member: result, accessToken: token });
         
    } catch (err) {
        console.log("Error, signup:", err);
        if (err instanceof Errors) res.status(err.code).json(err);
        else res.status(Errors.standard.code).json(Errors.standard);
    }

}

memberController.login = async (req: Request, res: Response) => {
    try {
        console.log("login");
        const input: LoginInput = req.body,
              result = await memberService.login(input),
              token = await authService.createToken(result);

        res.cookie("accessToken", token, {maxAge: AUTH_TIMER * 3600 * 1000,
            httpOnly: false,
        });
        res.status(HttpCode.OK).json({ member: result, accessToken: token });

    } catch(err) {
        console.log("Error, login:", err);
        if (err instanceof Errors) res.status(err.code).json(err);
        else res.status(Errors.standard.code).json(Errors.standard);
    }
}

memberController.logout = (req: ExtendedRequest, res: Response) => { 
    try {
        console.log("Logout");
        res.clearCookie("accessToken", { httpOnly: true, path: "/"});

        res.status(HttpCode.OK).json({Logout: true});

    } catch (err) {
        console.log("Error, logout:", err);
        if (err instanceof Errors) res.status(err.code).json(err);
        else res.status(Errors.standard.code).json(Errors.standard);
    }
}

// memberController.getMemberDetail =async (req: ExtendedRequest, res: Response) => {
//     try {
//         console.log("getMemberDetail");
//         const result = await memberService.getMemberDetail(req.member);

//         res.status(HttpCode.OK).json(result);
//     } catch (err) {
//         console.log("Error, getMemberDetail:", err);
//         if (err instanceof Errors) res.status(err.code).json(err);
//         else res.status(Errors.standard.code).json(Errors.standard);
//     }
// }

memberController.updateMember = async(req: ExtendedRequest, res: Response) => {
    try {
        console.log("updateMember");
        const { memberNick, memberPhone, memberAddress, memberDesc } = req.body;
        const input = { memberNick, memberPhone, memberAddress, memberDesc } as MemberUpdateInput;
        if (req.file) input.memberImage = req.file.path.replace(/\\/, "/");
        const result = await memberService.updateMember(req.member, input);

        res.status(HttpCode.OK).json(result);

    } catch (err) {
        console.log("Error,updateMember:", err);
        if (err instanceof Errors) res.status(err.code).json(err);
        else res.status(Errors.standard.code).json(Errors.standard);
    }
}

memberController.getTopUsers = async (req: Request, res: Response ) => {
    try {
        console.log("getTopUsers");
        
        const result = await memberService.getTopUsers();

        res.status(HttpCode.OK).json(result)

    } catch (err) {
        console.log("Error, getTopUsers:", err);
        if (err instanceof Errors) res.status(err.code).json(err);
        else res.status(Errors.standard.code).json(Errors.standard);
    }
}

memberController.verifyAuth = async (req: ExtendedRequest, res: Response, next: NextFunction) => {
    try{
        const token = req.cookies["accessToken"];
        if(token) {
            // Load the member from the database: blocked or deleted users are refused
            const decoded = await authService.checkAuth(token);
            const member = await memberService.getActiveMember(decoded._id);
            if (member) req.member = member;
        }

        if(!req.member) throw new Errors(HttpCode.UNAUTHORIZED, Message.NOT_AUTHENTICATED);

        next();
    } catch (err) {
        console.log("Error,verifyAuth:", err);
        if (err instanceof Errors) res.status(err.code).json(err);
        else res.status(Errors.standard.code).json(Errors.standard);
    }
}

memberController.retrieveAuth = async  (req:ExtendedRequest, res: Response, next: NextFunction) => {
    try{
        const token = req.cookies["accessToken"];
        if(token) {
            // A non-active member is treated as a guest
            const decoded = await authService.checkAuth(token);
            const member = await memberService.getActiveMember(decoded._id);
            if (member) req.member = member;
        }

        next();
    } catch (err) {
        console.log("Error, retrieveAuth:", err);
        next();
    }
}

export default memberController;