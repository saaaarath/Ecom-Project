import Product from "../models/product.model.js";
import { redis } from "../lib/redis.js";
import Coupon from "../models/coupon.model.js";

const ABANDONMENT_WINDOW_MS = 6 * 60 * 60 * 1000;

const getCartProductId = (cartItem) => {
	if (!cartItem) return null;
	if (cartItem.product) return cartItem.product.toString();
	if (cartItem.id) return cartItem.id.toString();
	if (cartItem._id) return cartItem._id.toString();
	return null;
};

const buildCartSnapshot = (cartItems = []) => {
	const normalizedItems = cartItems
		.map((item) => ({
			productId: getCartProductId(item),
			quantity: item.quantity || 1,
		}))
		.filter((item) => Boolean(item.productId));

	return {
		updatedAt: Date.now(),
		itemCount: normalizedItems.reduce((total, item) => total + item.quantity, 0),
		items: normalizedItems,
	};
};

const syncCartInsightsCache = async (user) => {
	const snapshot = buildCartSnapshot(user.cartItems);
	await redis.set(`cart_activity:${user._id.toString()}`, JSON.stringify(snapshot), "EX", 7 * 24 * 60 * 60);
	return snapshot;
};

const issueComebackCoupon = async (userId) => {
	const existingCoupon = await Coupon.findOne({ userId });
	if (existingCoupon?.isActive) return existingCoupon;

	if (existingCoupon && !existingCoupon.isActive) {
		existingCoupon.code = "COME" + Math.random().toString(36).substring(2, 8).toUpperCase();
		existingCoupon.discountPercentage = 12;
		existingCoupon.expirationDate = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
		existingCoupon.isActive = true;
		await existingCoupon.save();
		return existingCoupon;
	}

	const newCoupon = new Coupon({
		code: "COME" + Math.random().toString(36).substring(2, 8).toUpperCase(),
		discountPercentage: 12,
		expirationDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
		userId,
	});

	await newCoupon.save();
	return newCoupon;
};

export const getCartProducts = async (req, res) => {
	try {
		const products = await Product.find({ _id: { $in: req.user.cartItems } });

		// add quantity for each product
		const cartItems = products.map((product) => {
			const item = req.user.cartItems.find((cartItem) => cartItem.id === product.id);
			return { ...product.toJSON(), quantity: item.quantity };
		});

		res.json(cartItems);
	} catch (error) {
		console.log("Error in getCartProducts controller", error.message);
		res.status(500).json({ message: "Server error", error: error.message });
	}
};

export const addToCart = async (req, res) => {
	try {
		const { productId } = req.body;
		const user = req.user;

		const existingItem = user.cartItems.find((item) => item.id === productId);
		if (existingItem) {
			existingItem.quantity += 1;
		} else {
			user.cartItems.push(productId);
		}

		await user.save();
		await syncCartInsightsCache(user);
		res.json(user.cartItems);
	} catch (error) {
		console.log("Error in addToCart controller", error.message);
		res.status(500).json({ message: "Server error", error: error.message });
	}
};

export const removeAllFromCart = async (req, res) => {
	try {
		const { productId } = req.body;
		const user = req.user;
		if (!productId) {
			user.cartItems = [];
		} else {
			user.cartItems = user.cartItems.filter((item) => item.id !== productId);
		}
		await user.save();
		await syncCartInsightsCache(user);
		res.json(user.cartItems);
	} catch (error) {
		res.status(500).json({ message: "Server error", error: error.message });
	}
};

export const updateQuantity = async (req, res) => {
	try {
		const { id: productId } = req.params;
		const { quantity } = req.body;
		const user = req.user;
		const existingItem = user.cartItems.find((item) => item.id === productId);

		if (existingItem) {
			if (quantity === 0) {
				user.cartItems = user.cartItems.filter((item) => item.id !== productId);
				await user.save();
				await syncCartInsightsCache(user);
				return res.json(user.cartItems);
			}

			existingItem.quantity = quantity;
			await user.save();
			await syncCartInsightsCache(user);
			res.json(user.cartItems);
		} else {
			res.status(404).json({ message: "Product not found" });
		}
	} catch (error) {
		console.log("Error in updateQuantity controller", error.message);
		res.status(500).json({ message: "Server error", error: error.message });
	}
};

export const getCartInsights = async (req, res) => {
	try {
		const cacheKey = `cart_activity:${req.user._id.toString()}`;
		const cachedInsights = await redis.get(cacheKey);
		const fallbackSnapshot = buildCartSnapshot(req.user.cartItems);
		const snapshot = cachedInsights ? JSON.parse(cachedInsights) : fallbackSnapshot;

		const now = Date.now();
		const timeSinceUpdate = now - Number(snapshot.updatedAt || now);
		const isCartAbandoned = snapshot.itemCount > 0 && timeSinceUpdate >= ABANDONMENT_WINDOW_MS;
		const isHighValueUser = (req.user.purchaseMetrics?.totalSpent || 0) >= 500;

		let comebackCoupon = null;
		if (isCartAbandoned) {
			comebackCoupon = await issueComebackCoupon(req.user._id);
		}

		const leftItemIds = (snapshot.items || []).map((item) => item.productId).slice(0, 4);
		const leftItems = await Product.find({ _id: { $in: leftItemIds } })
			.select("_id name image price category")
			.lean();

		const quantityMap = new Map((snapshot.items || []).map((item) => [item.productId, item.quantity]));

		const leftItemsWithQuantity = leftItems.map((item) => ({
			...item,
			quantity: quantityMap.get(item._id.toString()) || 1,
		}));

		const totalOrders = req.user.purchaseMetrics?.totalOrders || 0;
		const purchaseFrequency = req.user.purchaseMetrics?.frequencySegment || "new";

		res.json({
			isHighValueUser,
			isCartAbandoned,
			leftItems: leftItemsWithQuantity,
			leftItemsCount: snapshot.itemCount || 0,
			purchaseFrequency,
			totalOrders,
			comebackCoupon: comebackCoupon
				? {
					code: comebackCoupon.code,
					discountPercentage: comebackCoupon.discountPercentage,
					expirationDate: comebackCoupon.expirationDate,
				}
				: null,
		});
	} catch (error) {
		console.log("Error in getCartInsights controller", error.message);
		res.status(500).json({ message: "Server error", error: error.message });
	}
};
