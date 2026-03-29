import express from "express";
import {
	addToCart,
	getCartInsights,
	getCartProducts,
	removeAllFromCart,
	updateQuantity,
} from "../controllers/cart.controller.js";
import { protectRoute } from "../middleware/auth.middleware.js";

const router = express.Router();

router.get("/", protectRoute, getCartProducts);
router.get("/insights", protectRoute, getCartInsights);
router.post("/", protectRoute, addToCart);
router.delete("/", protectRoute, removeAllFromCart);
router.put("/:id", protectRoute, updateQuantity);

export default router;
