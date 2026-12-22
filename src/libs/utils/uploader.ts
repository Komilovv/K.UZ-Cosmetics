import fs from "fs";
import multer from "multer";
import {v4} from "uuid";
import { NextFunction, Request, Response } from "express";
import Errors, { HttpCode, Message } from "../Errors";

/** MULTER IMAGE UPLOADER **/
const UPLOAD_FOLDERS = ["member", "products"];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
// The extension comes from the MIME type, never from the original filename
const ALLOWED_TYPES: { [mime: string]: string } = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
};

// multer does not create folders, so make sure they exist at startup
UPLOAD_FOLDERS.forEach((folder) => {
    fs.mkdirSync(`./uploads/${folder}`, { recursive: true });
});

 // define
function getTargetImageStorage(address: any) {
    return multer.diskStorage({
        destination: function (req, file, cb) {
            cb(null, `./uploads/${address}`);
        },
        filename: function (req, file, cb) {
            const extension = ALLOWED_TYPES[file.mimetype];
            const random_name = v4() + extension;
            cb(null, random_name);
        },
    });
}

// uploader function
const makeUploader = (address: string) => {
    const storage = getTargetImageStorage(address);
    return multer({
        storage: storage,
        limits: { fileSize: MAX_FILE_SIZE },
        fileFilter: function (req, file, cb) {
            if (ALLOWED_TYPES[file.mimetype]) cb(null, true);
            else cb(new Errors(HttpCode.BAD_REQUEST, Message.WRONG_FILE_TYPE));
        },
    });
};

const getUploadMessage = (err: any): Message | null => {
    if (err instanceof Errors && err.message === Message.WRONG_FILE_TYPE) return err.message;
    if (err instanceof multer.MulterError) {
        return err.code === "LIMIT_FILE_SIZE" ? Message.FILE_TOO_LARGE : Message.UPLOAD_FAILED;
    }
    return null;
};

// Upload errors on API routes: 400 with the usual error shape
export const apiUploadError = (err: any, req: Request, res: Response, next: NextFunction) => {
    const message = getUploadMessage(err);
    if (!message) return next(err);
    res.status(HttpCode.BAD_REQUEST).json(new Errors(HttpCode.BAD_REQUEST, message));
};

// Upload errors on admin pages: a readable message
export const adminUploadError = (err: any, req: Request, res: Response, next: NextFunction) => {
    const message = getUploadMessage(err);
    if (!message) return next(err);
    if (req.path === "/signup") {
        res.status(HttpCode.BAD_REQUEST).render("signup", { message: message });
    } else {
        // message is one of our own constant texts, never user input
        res.status(HttpCode.BAD_REQUEST).send(
            `<script> alert(${JSON.stringify(message)}); window.location.replace("/admin/product/all") </script>`
        );
    }
};

export default makeUploader;
