import { redis } from "../lib/redis.js";
import cloudinary from "../lib/cloudinary.js";
import Product from "../models/product.model.js";
import Order from "../models/order.model.js";

export const getAllProducts = async (req, res) => {
	try {
		const products = await Product.find({}); // find all products
		res.json({ products });
	} catch (error) {
		console.log("Error in getAllProducts controller", error.message);
		res.status(500).json({ message: "Server error", error: error.message });
	}
};

export const getFeaturedProducts = async (req, res) => {
	try {
		let featuredProducts = await redis.get("featured_products");
		if (featuredProducts) {
			return res.json(JSON.parse(featuredProducts));
		}

		// if not in redis, fetch from mongodb
		// .lean() is gonna return a plain javascript object instead of a mongodb document
		// which is good for performance
		featuredProducts = await Product.find({ isFeatured: true }).sort({ pushPriority: -1, createdAt: -1 }).lean();

		if (!featuredProducts) {
			return res.status(404).json({ message: "No featured products found" });
		}

		// store in redis for future quick access

		await redis.set("featured_products", JSON.stringify(featuredProducts));

		res.json(featuredProducts);
	} catch (error) {
		console.log("Error in getFeaturedProducts controller", error.message);
		res.status(500).json({ message: "Server error", error: error.message });
	}
};

export const createProduct = async (req, res) => {
	try {
		const { name, description, price, image, category, stock, lowStockThreshold, pushPriority } = req.body;

		let cloudinaryResponse = null;

		if (image) {
			cloudinaryResponse = await cloudinary.uploader.upload(image, { folder: "products" });
		}

		const product = await Product.create({
			name,
			description,
			price,
			image: cloudinaryResponse?.secure_url ? cloudinaryResponse.secure_url : "",
			category,
			stock: Number.isFinite(Number(stock)) ? Number(stock) : undefined,
			lowStockThreshold: Number.isFinite(Number(lowStockThreshold)) ? Number(lowStockThreshold) : undefined,
			pushPriority: Number.isFinite(Number(pushPriority)) ? Number(pushPriority) : undefined,
		});

		res.status(201).json(product);
	} catch (error) {
		console.log("Error in createProduct controller", error.message);
		res.status(500).json({ message: "Server error", error: error.message });
	}
};

export const deleteProduct = async (req, res) => {
	try {
		const product = await Product.findById(req.params.id);

		if (!product) {
			return res.status(404).json({ message: "Product not found" });
		}

		if (product.image) {
			const publicId = product.image.split("/").pop().split(".")[0];
			try {
				await cloudinary.uploader.destroy(`products/${publicId}`);
				console.log("deleted image from cloduinary");
			} catch (error) {
				console.log("error deleting image from cloduinary", error);
			}
		}

		await Product.findByIdAndDelete(req.params.id);

		res.json({ message: "Product deleted successfully" });
	} catch (error) {
		console.log("Error in deleteProduct controller", error.message);
		res.status(500).json({ message: "Server error", error: error.message });
	}
};

export const getRecommendedProducts = async (req, res) => {
	try {
		const products = await Product.aggregate([
			{
				$sample: { size: 4 },
			},
			{
				$project: {
					_id: 1,
					name: 1,
					description: 1,
					image: 1,
					price: 1,
				},
			},
		]);

		res.json(products);
	} catch (error) {
		console.log("Error in getRecommendedProducts controller", error.message);
		res.status(500).json({ message: "Server error", error: error.message });
	}
};

export const getProductsByCategory = async (req, res) => {
	const { category } = req.params;
	try {
		const products = await Product.find({ category });
		res.json({ products });
	} catch (error) {
		console.log("Error in getProductsByCategory controller", error.message);
		res.status(500).json({ message: "Server error", error: error.message });
	}
};

export const getTrendingProducts = async (req, res) => {
	try {
		const trendingProducts = await Order.aggregate([
			{ $unwind: "$products" },
			{
				$group: {
					_id: "$products.product",
					unitsSold: { $sum: "$products.quantity" },
					revenue: { $sum: { $multiply: ["$products.quantity", "$products.price"] } },
				},
			},
			{ $sort: { unitsSold: -1, revenue: -1 } },
			{ $limit: 8 },
			{
				$lookup: {
					from: "products",
					localField: "_id",
					foreignField: "_id",
					as: "product",
				},
			},
			{ $unwind: "$product" },
			{
				$project: {
					_id: "$product._id",
					name: "$product.name",
					description: "$product.description",
					image: "$product.image",
					price: "$product.price",
					category: "$product.category",
					isFeatured: "$product.isFeatured",
					pushPriority: "$product.pushPriority",
					unitsSold: 1,
				},
			},
		]);

		res.json(trendingProducts);
	} catch (error) {
		console.log("Error in getTrendingProducts controller", error.message);
		res.status(500).json({ message: "Server error", error: error.message });
	}
};

export const toggleFeaturedProduct = async (req, res) => {
	try {
		const product = await Product.findById(req.params.id);
		if (product) {
			product.isFeatured = !product.isFeatured;
			const updatedProduct = await product.save();
			await updateFeaturedProductsCache();
			res.json(updatedProduct);
		} else {
			res.status(404).json({ message: "Product not found" });
		}
	} catch (error) {
		console.log("Error in toggleFeaturedProduct controller", error.message);
		res.status(500).json({ message: "Server error", error: error.message });
	}
};

export const updatePushPriority = async (req, res) => {
	try {
		const { pushPriority } = req.body;
		if (!Number.isFinite(Number(pushPriority)) || Number(pushPriority) < 0) {
			return res.status(400).json({ message: "pushPriority must be a positive number or zero" });
		}

		const product = await Product.findByIdAndUpdate(
			req.params.id,
			{ pushPriority: Number(pushPriority) },
			{ new: true }
		);

		if (!product) {
			return res.status(404).json({ message: "Product not found" });
		}

		await updateFeaturedProductsCache();
		res.json(product);
	} catch (error) {
		console.log("Error in updatePushPriority controller", error.message);
		res.status(500).json({ message: "Server error", error: error.message });
	}
};

export const updateInventory = async (req, res) => {
	try {
		const updatePayload = {};
		const { stock, lowStockThreshold } = req.body;

		if (stock !== undefined) {
			if (!Number.isFinite(Number(stock)) || Number(stock) < 0) {
				return res.status(400).json({ message: "stock must be a positive number or zero" });
			}
			updatePayload.stock = Number(stock);
		}

		if (lowStockThreshold !== undefined) {
			if (!Number.isFinite(Number(lowStockThreshold)) || Number(lowStockThreshold) < 0) {
				return res.status(400).json({ message: "lowStockThreshold must be a positive number or zero" });
			}
			updatePayload.lowStockThreshold = Number(lowStockThreshold);
		}

		const product = await Product.findByIdAndUpdate(req.params.id, updatePayload, { new: true });

		if (!product) {
			return res.status(404).json({ message: "Product not found" });
		}

		res.json(product);
	} catch (error) {
		console.log("Error in updateInventory controller", error.message);
		res.status(500).json({ message: "Server error", error: error.message });
	}
};

async function updateFeaturedProductsCache() {
	try {
		// The lean() method  is used to return plain JavaScript objects instead of full Mongoose documents. This can significantly improve performance

		const featuredProducts = await Product.find({ isFeatured: true }).sort({ pushPriority: -1, createdAt: -1 }).lean();
		await redis.set("featured_products", JSON.stringify(featuredProducts));
	} catch (error) {
		console.log("error in update cache function");
	}
}
