import Order from "../models/order.model.js";
import Product from "../models/product.model.js";
import User from "../models/user.model.js";

export const getAnalyticsData = async () => {
	const totalUsers = await User.countDocuments();
	const totalProducts = await Product.countDocuments();
	const lowStockProducts = await Product.countDocuments({
		$expr: { $lte: ["$stock", "$lowStockThreshold"] },
	});

	const salesData = await Order.aggregate([
		{
			$group: {
				_id: null, // it groups all documents together,
				totalSales: { $sum: 1 },
				totalRevenue: { $sum: "$totalAmount" },
			},
		},
	]);

	const { totalSales, totalRevenue } = salesData[0] || { totalSales: 0, totalRevenue: 0 };
	const averageOrderValue = totalSales > 0 ? totalRevenue / totalSales : 0;

	const categoryRevenue = await Order.aggregate([
		{ $unwind: "$products" },
		{
			$lookup: {
				from: "products",
				localField: "products.product",
				foreignField: "_id",
				as: "productDetails",
			},
		},
		{ $unwind: "$productDetails" },
		{
			$group: {
				_id: "$productDetails.category",
				totalRevenue: { $sum: { $multiply: ["$products.quantity", "$products.price"] } },
			},
		},
		{ $sort: { totalRevenue: -1 } },
		{ $limit: 1 },
	]);

	const topRevenueCategory = categoryRevenue[0]
		? {
				name: categoryRevenue[0]._id,
				revenue: categoryRevenue[0].totalRevenue,
		  }
		: null;

	return {
		users: totalUsers,
		products: totalProducts,
		totalSales,
		totalRevenue,
		averageOrderValue,
		topRevenueCategory,
		lowStockProducts,
		// Placeholder: Add marketplace commission metrics here in the future.
		// Placeholder: Add premium membership subscription metrics here in the future.
	};
};

export const getDailySalesData = async (startDate, endDate) => {
	try {
		const dailySalesData = await Order.aggregate([
			{
				$match: {
					createdAt: {
						$gte: startDate,
						$lte: endDate,
					},
				},
			},
			{
				$group: {
					_id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
					sales: { $sum: 1 },
					revenue: { $sum: "$totalAmount" },
				},
			},
			{ $sort: { _id: 1 } },
		]);

		// example of dailySalesData
		// [
		// 	{
		// 		_id: "2024-08-18",
		// 		sales: 12,
		// 		revenue: 1450.75
		// 	},
		// ]

		const dateArray = getDatesInRange(startDate, endDate);
		// console.log(dateArray) // ['2024-08-18', '2024-08-19', ... ]

		return dateArray.map((date) => {
			const foundData = dailySalesData.find((item) => item._id === date);

			return {
				date,
				sales: foundData?.sales || 0,
				revenue: foundData?.revenue || 0,
			};
		});
	} catch (error) {
		throw error;
	}
};

function getDatesInRange(startDate, endDate) {
	const dates = [];
	let currentDate = new Date(startDate);

	while (currentDate <= endDate) {
		dates.push(currentDate.toISOString().split("T")[0]);
		currentDate.setDate(currentDate.getDate() + 1);
	}

	return dates;
}
