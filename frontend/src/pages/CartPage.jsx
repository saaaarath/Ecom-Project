import { Link } from "react-router-dom";
import { useCartStore } from "../stores/useCartStore";
import { motion } from "framer-motion";
import { ShoppingCart } from "lucide-react";
import CartItem from "../components/CartItem";
import PeopleAlsoBought from "../components/PeopleAlsoBought";
import OrderSummary from "../components/OrderSummary";
import GiftCouponCard from "../components/GiftCouponCard";
import { useEffect } from "react";
import ProductCard from "../components/ProductCard";

const CartPage = () => {
	const { cart, insights, getCartInsights } = useCartStore();

	useEffect(() => {
		getCartInsights();
	}, [getCartInsights]);

	return (
		<div className='py-8 md:py-16'>
			<div className='mx-auto max-w-screen-xl px-4 2xl:px-0'>
				<div className='mt-6 sm:mt-8 md:gap-6 lg:flex lg:items-start xl:gap-8'>
					<motion.div
						className='mx-auto w-full flex-none lg:max-w-2xl xl:max-w-4xl'
						initial={{ opacity: 0, x: -20 }}
						animate={{ opacity: 1, x: 0 }}
						transition={{ duration: 0.5, delay: 0.2 }}
					>
						{cart.length === 0 ? (
							<EmptyCartUI />
						) : (
							<div className='space-y-6'>
								{insights?.isHighValueUser && (
									<div className='rounded-lg border border-emerald-500/30 bg-gray-800 p-4'>
										<p className='text-sm font-semibold uppercase tracking-wide text-emerald-300'>
											Loyal Customer
										</p>
										<p className='mt-1 text-sm text-gray-300'>
											Thank you for your repeat purchases. Personalized offers are available in your coupon
											section.
										</p>
									</div>
								)}

								{insights?.isCartAbandoned && insights?.comebackCoupon && (
									<div className='rounded-lg border border-emerald-500/30 bg-gray-800 p-4'>
										<p className='text-sm font-semibold uppercase tracking-wide text-emerald-300'>
											Comeback Discount Unlocked
										</p>
										<p className='mt-1 text-sm text-gray-300'>
											Use code <span className='font-semibold text-emerald-300'>{insights.comebackCoupon.code}</span>{" "}
											for {insights.comebackCoupon.discountPercentage}% off.
										</p>
									</div>
								)}

								{cart.map((item) => (
									<CartItem key={item._id} item={item} />
								))}

								{insights?.leftItems?.length > 0 && (
									<div className='pt-6'>
										<h3 className='text-2xl font-semibold text-emerald-400'>You Left Items</h3>
										<p className='mt-1 text-sm text-gray-400'>Pick up where you left off with fast cart recall.</p>
										<div className='mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2'>
											{insights.leftItems.map((item) => (
												<ProductCard key={item._id} product={item} />
											))}
										</div>
									</div>
								)}
							</div>
						)}
						{cart.length > 0 && <PeopleAlsoBought />}
					</motion.div>

					{cart.length > 0 && (
						<motion.div
							className='mx-auto mt-6 max-w-4xl flex-1 space-y-6 lg:mt-0 lg:w-full'
							initial={{ opacity: 0, x: 20 }}
							animate={{ opacity: 1, x: 0 }}
							transition={{ duration: 0.5, delay: 0.4 }}
						>
							<OrderSummary />
							<GiftCouponCard />
						</motion.div>
					)}
				</div>
			</div>
		</div>
	);
};
export default CartPage;

const EmptyCartUI = () => (
	<motion.div
		className='flex flex-col items-center justify-center space-y-4 py-16'
		initial={{ opacity: 0, y: 20 }}
		animate={{ opacity: 1, y: 0 }}
		transition={{ duration: 0.5 }}
	>
		<ShoppingCart className='h-24 w-24 text-gray-300' />
		<h3 className='text-2xl font-semibold '>Your cart is empty</h3>
		<p className='text-gray-400'>Looks like you {"haven't"} added anything to your cart yet.</p>
		<Link
			className='mt-4 rounded-md bg-emerald-500 px-6 py-2 text-white transition-colors hover:bg-emerald-600'
			to='/'
		>
			Start Shopping
		</Link>
	</motion.div>
);
