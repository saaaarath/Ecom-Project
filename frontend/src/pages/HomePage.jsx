import { useEffect } from "react";
import CategoryItem from "../components/CategoryItem";
import { useProductStore } from "../stores/useProductStore";
import FeaturedProducts from "../components/FeaturedProducts";
import ProductCard from "../components/ProductCard";
import { useUserStore } from "../stores/useUserStore";
import { useCartStore } from "../stores/useCartStore";

const categories = [
	{ href: "/jeans", name: "Jeans", imageUrl: "/jeans.jpg" },
	{ href: "/t-shirts", name: "T-shirts", imageUrl: "/tshirts.jpg" },
	{ href: "/shoes", name: "Shoes", imageUrl: "/shoes.jpg" },
	{ href: "/glasses", name: "Glasses", imageUrl: "/glasses.png" },
	{ href: "/jackets", name: "Jackets", imageUrl: "/jackets.jpg" },
	{ href: "/suits", name: "Suits", imageUrl: "/suits.jpg" },
	{ href: "/bags", name: "Bags", imageUrl: "/bags.jpg" },
];

const HomePage = () => {
	const { fetchFeaturedProducts, fetchTrendingProducts, products, trendingProducts, loading } = useProductStore();
	const { user } = useUserStore();
	const { insights, getCartInsights } = useCartStore();

	useEffect(() => {
		fetchFeaturedProducts();
		fetchTrendingProducts();
	}, [fetchFeaturedProducts, fetchTrendingProducts]);

	useEffect(() => {
		if (!user) return;
		getCartInsights();
	}, [getCartInsights, user]);

	return (
		<div className='relative min-h-screen text-white overflow-hidden'>
			<div className='relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16'>
				<h1 className='text-center text-5xl sm:text-6xl font-bold text-emerald-400 mb-4'>
					Explore Our Categories
				</h1>
				<p className='text-center text-xl text-gray-300 mb-12'>
					Discover the latest trends in eco-friendly fashion
				</p>

				{user && insights?.isHighValueUser && (
					<div className='mb-6 rounded-lg border border-emerald-500/30 bg-gray-800/80 p-4'>
						<p className='text-sm font-semibold uppercase tracking-wide text-emerald-300'>Loyalty Reward</p>
						<p className='mt-1 text-gray-200'>
							You are one of our high value shoppers. Smart discounts are automatically prioritized for your
							account.
						</p>
					</div>
				)}

				{user && insights?.isCartAbandoned && insights?.comebackCoupon && (
					<div className='mb-8 rounded-lg border border-emerald-500/30 bg-gray-800/80 p-4'>
						<p className='text-sm font-semibold uppercase tracking-wide text-emerald-300'>Comeback Offer</p>
						<p className='mt-1 text-gray-200'>
							You left items in your cart. Use{" "}
							<span className='font-semibold text-emerald-300'>{insights.comebackCoupon.code}</span> for{" "}
							{insights.comebackCoupon.discountPercentage}% off.
						</p>
					</div>
				)}

				<div className='mb-10 grid grid-cols-1 gap-4 sm:grid-cols-3'>
					<div className='rounded-lg border border-emerald-500/30 bg-gray-800/80 p-4'>
						<p className='text-sm font-semibold text-emerald-300'>Performance Badge</p>
						<p className='mt-1 text-sm text-gray-300'>Fast Cart Recall with Redis</p>
					</div>
					<div className='rounded-lg border border-emerald-500/30 bg-gray-800/80 p-4'>
						<p className='text-sm font-semibold text-emerald-300'>Smart Discount Badge</p>
						<p className='mt-1 text-sm text-gray-300'>Auto coupon generation engine</p>
					</div>
					<div className='rounded-lg border border-emerald-500/30 bg-gray-800/80 p-4'>
						<p className='text-sm font-semibold text-emerald-300'>Real-time Analytics</p>
						<p className='mt-1 text-sm text-gray-300'>Admin sales insights with aggregation</p>
					</div>
				</div>

				<div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4'>
					{categories.map((category) => (
						<CategoryItem category={category} key={category.name} />
					))}
				</div>

				{!loading && products.length > 0 && <FeaturedProducts featuredProducts={products} />}

				{!loading && trendingProducts.length > 0 && (
					<div className='py-10'>
						<h2 className='text-center text-4xl sm:text-5xl font-bold text-emerald-400 mb-8'>Trending Now</h2>
						<div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6'>
							{trendingProducts.map((product) => (
								<ProductCard key={product._id} product={{ ...product, isTrending: true }} />
							))}
						</div>
					</div>
				)}
			</div>
		</div>
	);
};
export default HomePage;
