import mongoose, {Schema} from "mongoose";
import {  ProductCategory, ProductStatus } from "../libs/enums/product.enum";


const productSchema = new Schema({
    productStatus:{
        type: String,
        enum: ProductStatus,
        default: ProductStatus.ACTIVE,
    }, 

    productCategory: {
        type: String,
        enum: ProductCategory, 
        required: true,
    },

    productName: {
        type: String,
        required: true,
    },

    productPrice: {
        type: Number,
        required: true,
        min: 0,
    },

    productLeftCount: {
        type: Number,
        required: true,
        min: 0,
    },

    productDesc: {
        type: String,
    },

    productImages: {
        type: [String],
        default: [],
    },

    productViews:{
        type: Number,
        default: 0,
    },

  },
  { timestamps: true } // it provides the availablity of createdAt and updatedAt
);

productSchema.index(
    {productName: 1},
    {unique: true}
);
export default mongoose.model("Product", productSchema); 