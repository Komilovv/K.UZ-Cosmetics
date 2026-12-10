import { ProductCategory, ProductStatus } from "../enums/product.enum";
import { Types } from "mongoose";

export interface Product {
    _id: Types.ObjectId;
    productStatus: ProductStatus;
    productCategory: ProductCategory;
    productName: string;
    productPrice: number;
    productLeftCount: number;
    productDesc?: string | null;  
    productImages: string[];
    productViews: number;
    createdAt: Date;
    updatedAt: Date;
}

export interface ProductInquiry {
    order: string;
    page: number;
    limit: number;
    productCategory?: ProductCategory;
    search?: string;
}

export interface ProductInput {
    productStatus?: ProductStatus;
    productCategory: ProductCategory;
    productName: string;
    productPrice: number;
    productLeftCount: number;
    productDesc?: string | null;
    productImages?: string[];
    productViews?: number;
}

export interface ProductUpdateInput {
    _id: Types.ObjectId;
    productStatus?: ProductStatus;
    productCategory?: ProductCategory;
    productName?: string;
    productPrice?: number;
    productLeftCount?: number;
    productDesc?: string | null;
    productImages?: string[];
    productViews?: number;
}