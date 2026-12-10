import jwt from "jsonwebtoken";
import { Member } from "../libs/types/member";
import { AUTH_TIMER } from "../libs/config";
import Errors, { HttpCode, Message } from "../libs/Errors";

class AuthService {
    private readonly secretToken;

    constructor() {
        this.secretToken = process.env.SECRET_TOKEN as string;
    }
    // creating Token
    public async createToken(payload: Member): Promise<string> {
        return new Promise((resolve, reject) => {
            const duration = `${AUTH_TIMER}h`;
            jwt.sign(payload, process.env.SECRET_TOKEN as string, {
                expiresIn: duration,
            }, (err, token) => {
                    if (err) 
                        reject(
                            new Errors(HttpCode.UNAUTHORIZED, Message.TOKEN_CREATION_FAILED)
                        );
                        else resolve(token as string);
            });
        });
    }
    // checking the token
    public async checkAuth(token: string): Promise<Member> {
        const result = (await jwt.verify(token, this.secretToken
        )) as Member;
        console.log(result.memberNick);

        return result;
    }

}

export default AuthService;