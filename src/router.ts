 import express from "express";
import memberController from "./controllers/member.controller";
import uploader, { apiUploadError } from "./libs/utils/uploader";
import productController from "./controllers/product.controller";
import orderController from "./controllers/order.controller";
const router = express.Router();

// Member 
// router.get("/member/restaurant", memberController.getRestaurant);
router.post("/member/signup", memberController.signup); // API
router.post("/member/login", memberController.login); // API
// No verifyAuth: blocked or expired users must still be able to log out
router.post("/member/logout", memberController.logout);
// router.get(
//     "/member/detail", 
//     memberController.verifyAuth,
//     memberController.getMemberDetail
// );
router.post(
    "/member/update",
    memberController.verifyAuth,
    uploader("member").single("memberImage"),
    memberController.updateMember
);
router.get("/member/top-users", memberController.getTopUsers);

// Product
router.get("/product/all", productController.getProducts);
router.get("/product/:id", 
    memberController.retrieveAuth,
    productController.getProduct
);

// Order
router.post(
    "/order/create", 
    memberController.verifyAuth,
    orderController.createOrder);

router.get(
    "/order/all", 
    memberController.verifyAuth,
    orderController.getMyOrders
);

router.post(
    "/order/update",
    memberController.verifyAuth,
    orderController.updateOrder
);

// Rejected uploads -> 400
router.use(apiUploadError);

export default router;      