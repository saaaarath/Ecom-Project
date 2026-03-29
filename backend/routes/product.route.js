import express from "express";
import {
	createProduct,
	deleteProduct,
	getAllProducts,
	getFeaturedProducts,
	getProductsByCategory,
	getRecommendedProducts,
	getTrendingProducts,
	toggleFeaturedProduct,
	updateInventory,
	updatePushPriority,
} from "../controllers/product.controller.js";
import { adminRoute, protectRoute } from "../middleware/auth.middleware.js";

const router = express.Router();

router.get("/", protectRoute, adminRoute, getAllProducts);
router.get("/featured", getFeaturedProducts);
router.get("/trending", getTrendingProducts);
router.get("/category/:category", getProductsByCategory);
router.get("/recommendations", getRecommendedProducts);
router.post("/", protectRoute, adminRoute, createProduct);
router.patch("/:id", protectRoute, adminRoute, toggleFeaturedProduct);
router.patch("/:id/push-priority", protectRoute, adminRoute, updatePushPriority);
router.patch("/:id/inventory", protectRoute, adminRoute, updateInventory);
router.delete("/:id", protectRoute, adminRoute, deleteProduct);

export default router;
