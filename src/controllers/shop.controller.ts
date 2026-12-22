import { T } from "../libs/types/common";
import {NextFunction, Request, Response} from "express";
import { AdminRequest, LoginInput, MemberInput, MemberUpdateInput } from "../libs/types/member";
import MemberService from "../service-models/Member.service";
import { MemberType } from "../libs/enums/member.enum";
import Errors, { HttpCode, Message } from "../libs/Errors";
import crypto from "crypto";
import fs from "fs";

const shopController: T = {};
const memberService = new MemberService();

// Constant-time compare, so the code cannot be guessed by timing
const isSameSecret = (input: any, secret: string): boolean => {
    if (typeof input !== "string") return false;
    const a = crypto.createHash("sha256").update(input).digest();
    const b = crypto.createHash("sha256").update(secret).digest();
    return crypto.timingSafeEqual(a, b);
};

// Shop
shopController.goHome = (req: Request, res: Response) => {
    try{
        console.log("goHome");
        res.render("home");

    } catch(err) {
        console.log("Error, goHome:", err);
        res.redirect("/admin");
    }
}

shopController.getLogin = (req: Request, res: Response) => {
    try {
        console.log("getLogin")
        res.render("login");
    } catch(err) {
        console.log("Error, getLogin:", err);
        res.redirect("/admin");
    }
}

shopController.getSignup = (req: Request, res: Response) => {
    try {
        console.log("getSignup")
        res.render("signup");
    } catch(err) {
        console.log("Error, getSignup:", err);
        res.redirect("/admin");
    }
}

shopController.processSignup = async (req: AdminRequest, res: Response) => {
    try {
        console.log("processSignup")
        // A secret code is required; without ADMIN_SIGNUP_CODE nobody can sign up
        const signupCode = process.env.ADMIN_SIGNUP_CODE;
        if (!signupCode)
            throw new Errors(HttpCode.FORBIDDEN, Message.SIGNUP_DISABLED);
        if (!isSameSecret(req.body.adminCode, signupCode))
            throw new Errors(HttpCode.FORBIDDEN, Message.WRONG_SIGNUP_CODE);

        const file = req.file;
        if(!file) 
            throw new Errors(HttpCode.BAD_REQUEST, Message.SOMETHING_WENT_WRONG);
        
        // Copy only allowed fields: clients must not set points, status or type
        const { memberNick, memberPhone, memberPassword } = req.body;
        const newMember: MemberInput = { memberNick, memberPhone, memberPassword };
        newMember.memberType = MemberType.SHOP;
        newMember.memberImage = file?.path.replace(/\\/g, "/");
        console.log(newMember.memberType)
        const result = await memberService.processSignup(newMember);
        console.log(result);
        req.session.member = JSON.parse(JSON.stringify(result));
        req.session.save(() => {
            res.redirect("/admin/product/all"); 
        });

    } catch(err) {
        console.log("Error, processSignup:", err);
        // Signup failed: do not keep the uploaded image
        if (req.file) {
            await fs.promises.unlink(req.file.path).catch((unlinkErr) => {
                console.log("Error, processSignup unlink:", unlinkErr);
            });
        }
        const code = err instanceof Errors ? err.code : Errors.standard.code;
        const message = err instanceof Errors ? err.message : Message.SOMETHING_WENT_WRONG;
        res.status(code).render("signup", { message: message });
    }
}

shopController.processLogin = async (req: AdminRequest, res: Response) => {
    try {
        console.log("processLogin")
        const input: LoginInput = req.body;
        const result = await memberService.processLogin(input);

        req.session.member = JSON.parse(JSON.stringify(result));
        req.session.save(() => {
            res.redirect("/admin/product/all"); 
        });

    } catch(err) {
        console.log("Error, processLogin:", err);
        const code = err instanceof Errors ? err.code : Errors.standard.code;
        const message = err instanceof Errors ? err.message : Message.SOMETHING_WENT_WRONG;
        res.status(code).render("login", { message: message });
    }
}

shopController.logout = async (req: AdminRequest, res: Response) => {
    try {
        console.log("logout");
        req.session.destroy(() => {
            res.redirect("/admin");
        })
    } catch(err) {
        console.log(err);
        res.redirect("/admin");
    }
}

shopController.checkAuthSession = async (req: AdminRequest, res: Response) => {
    try {
        console.log("checkAuthSession");
        if (req.session?.member)
            res.render("login", { message: `Logged in as: ${req.session.member.memberNick}` });
        else res.render("login", { message: Message.NOT_AUTHENTICATED });
    } catch(err) {
        console.log(err);
        res.send(err);
    }
}

shopController.verifyShop = async (req: AdminRequest, res: Response, next: NextFunction) => {
    try {
        // Check type and status in the database on every request
        const sessionMember = req.session?.member;
        const member = sessionMember
            ? await memberService.getActiveMember(sessionMember._id, MemberType.SHOP)
            : null;

        if (member) {
            req.member = member;
            return next();
        }
    } catch (err) {
        console.log("Error, verifyShop:", err);
    }
    res.send(`<script> alert("${Message.NOT_AUTHENTICATED}"); window.location.replace("/admin/login") </script>`);
};

// User

shopController.getUsers = async (req: Request, res: Response) => {
    try {
        console.log("getUsers");
        const result = await memberService.getUsers();
        res.render("users", {users: result});
    } catch(err) {
        console.log(err);
        res.redirect("/admin");
    }
}

shopController.updateUser = async (req: Request, res: Response) => {
    try{
        console.log("updateUser");
        const input: MemberUpdateInput = req.body;
        const result = await memberService.updateUser(input);
        
        res.status(HttpCode.OK).json({data: result});

    } catch(err) {
        console.log(err);
        if(err instanceof Errors) {
            res.status(err.code).json(err);
        } else {
            res.status(Errors.standard.code).json(Errors.standard);
        }
    }
}
export default shopController;