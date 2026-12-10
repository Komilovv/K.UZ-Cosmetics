import {Request, Response} from "express";
import { T } from "../libs/types/common";
import Errors, { HttpCode, Message } from "../libs/Errors";
import ProductService from "../service-models/Product.service";
import { ProductInput, ProductInquiry } from "../libs/types/product";
import { ProductCategory } from "../libs/enums/product.enum";
import { ExtendedRequest } from "../libs/types/member";

const productService = new ProductService;
const productController: T = {}

/**SPA */

productController.getProducts = async (req: Request, res: Response) => {
    try {
        console.log("getProducts");
        const {page, limit, order, productCategory, search} = req.query; // destraction
        const inquiry: ProductInquiry = {
            page: Number(page),
            limit: Number(limit),
            order: String(order),
        };

        if (productCategory) inquiry.productCategory = productCategory as ProductCategory;
        if (search) inquiry.search = String(search);

        const result = await productService.getProducts(inquiry);

        res.status(HttpCode.OK).json(result);      
    }
    catch (err) {
        console.log("Error, getProducts:", err);
        if(err instanceof Errors) res.status(err.code).json(err);
        else res.status(Errors.standard.code).json(Errors.standard);
    }
}

productController.getProduct = async (req: ExtendedRequest, res: Response) => {
    try {
        console.log("getProduct"); // debugging
        const { id } = req.params,
            memberId = req.member?._id ?? null,
            result = await productService.getProduct(memberId, id);

        res.status(HttpCode.OK).json(result);      
    }
    catch (err) {
        console.log("Error, getProduct:", err);
        if(err instanceof Errors) res.status(err.code).json(err);
        else res.status(Errors.standard.code).json(Errors.standard);
    }
}


productController.getAllProducts = async (req: Request, res: Response) => {
    try {
        console.log("getAllProducts");
        const data = await productService.getAllProducts();

        res.render("products", {products: data});
        
    }
    catch (err) {
        console.log("Error, getAllProducts:", err);
        if(err instanceof Errors) res.status(err.code).json(err);
        else res.status(Errors.standard.code).json(Errors.standard);
    }
}

productController.createNewProduct = async (req: Request, res: Response) => {
    try {
        console.log("createNewProduct");
        
        if (!Array.isArray(req.files) || !req.files.length)
            throw new Errors(HttpCode.BAD_REQUEST, Message.NO_DATA_FOUND);

        const data: ProductInput = req.body;
        data.productImages = req.files?.map((ele) => {
            return ele.path.replace(/\\/g, "/");
        });

        await productService.createNewProduct(data);
        res.send(`<script> alert("Product is created successfully!"); window.location.replace("/admin/product/all") </script>`);
        
    }
    catch (err) {
        console.log("Error, createNewProduct:", err);
        const message = err instanceof Errors? err.message : Message.SOMETHING_WENT_WRONG;
        res.send(`<script> alert("${message}"); window.location.replace("/admin/product/all") </script>`);
    }
}

productController.updateProduct = async (req: Request, res: Response) => {
    try {
        console.log("updateChosenProduct");
        const id = req.params.id;
        const result = await productService.updateChosenProduct(id, req.body);
        res.status(HttpCode.OK).json({data:result});
    }
    catch (err) {
        console.log("Error, updateChosenProduct:", err);
        const message = err instanceof Errors? err.message : Message.SOMETHING_WENT_WRONG;
        res.send(`<script> alert("${message}"); window.location.replace("/admin/product/all") </script>`);
    }
}

export default productController;