import express from "express";
import shopController from "./controllers/shop.controller";
import makeUploader, { adminUploadError } from "./libs/utils/uploader";
import productController from "./controllers/product.controller";

const routerAdmin = express.Router();
// Shop
routerAdmin.get("/", shopController.goHome);
routerAdmin.get("/login", shopController.getLogin);
routerAdmin.get("/signup", shopController.getSignup);
routerAdmin.post("/login", shopController.processLogin);
routerAdmin.post(
    "/signup",
    makeUploader("member").single("memberImage"),
    shopController.processSignup
);
routerAdmin.get("/logout", shopController.logout);
routerAdmin.get("/check-me", shopController.checkAuthSession);

// Product

routerAdmin.get(
    "/product/all", // API
    shopController.verifyShop, // Auth
    productController.getAllProducts
);
routerAdmin.post(
    "/product/create",
    shopController.verifyShop, // Auth
    makeUploader("products").array("productImages",6), // "productImages" is the field name of the file input in the form.
    productController.createNewProduct
);
routerAdmin.post(
    "/product/:id",
    shopController.verifyShop, // Auth
    productController.updateProduct
);

// User
routerAdmin.get(
    "/user/all", 
    shopController.verifyShop,
    shopController.getUsers
);
routerAdmin.post(
    "/user/edit", 
    shopController.verifyShop,
    shopController.updateUser
);

// Rejected uploads -> readable message
routerAdmin.use(adminUploadError);

export default routerAdmin;