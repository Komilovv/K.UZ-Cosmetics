export const AUTH_TIMER = 24;
export const MORGAN_FORMAT = `:method :url :response-time [:status] \n`;

import mongoose from "mongoose";

export const shapeIntoMongooseObjectId = (target: any) => {
    return typeof target === "string" ? new mongoose.Types.ObjectId(target) : target;
};

// true only for a real, non-empty string (blocks objects like {$ne: "x"})
export const isFilledString = (value: any): boolean => {
    return typeof value === "string" && value.trim() !== "";
};

// true only for a string that is a valid 24-character hex ObjectId
export const isObjectIdString = (value: any): boolean => {
    return typeof value === "string" && /^[0-9a-fA-F]{24}$/.test(value);
};
