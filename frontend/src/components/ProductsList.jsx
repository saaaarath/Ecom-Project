import { motion } from "framer-motion";
import { Trash, Star } from "lucide-react";
import { useProductStore } from "../stores/useProductStore";
import { useState } from "react";

const ProductsList = () => {
	const { deleteProduct, toggleFeaturedProduct, updatePushPriority, updateInventory, products } = useProductStore();
	const [inventoryDraft, setInventoryDraft] = useState({});

	const setDraftField = (productId, field, value) => {
		setInventoryDraft((prev) => ({
			...prev,
			[productId]: {
				...(prev[productId] || {}),
				[field]: value,
			},
		}));
	};

	console.log("products", products);

	return (
		<motion.div
			className='bg-gray-800 shadow-lg rounded-lg overflow-hidden max-w-4xl mx-auto'
			initial={{ opacity: 0, y: 20 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ duration: 0.8 }}
		>
			<table className=' min-w-full divide-y divide-gray-700'>
				<thead className='bg-gray-700'>
					<tr>
						<th
							scope='col'
							className='px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider'
						>
							Product
						</th>
						<th
							scope='col'
							className='px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider'
						>
							Price
						</th>
						<th
							scope='col'
							className='px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider'
						>
							Category
						</th>

						<th
							scope='col'
							className='px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider'
						>
							Featured
						</th>
						<th
							scope='col'
							className='px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider'
						>
							SCM Controls
						</th>
					</tr>
				</thead>

				<tbody className='bg-gray-800 divide-y divide-gray-700'>
					{products?.map((product) => (
						<tr key={product._id} className='hover:bg-gray-700'>
							<td className='px-6 py-4 whitespace-nowrap'>
								<div className='flex items-center'>
									<div className='flex-shrink-0 h-10 w-10'>
										<img
											className='h-10 w-10 rounded-full object-cover'
											src={product.image}
											alt={product.name}
										/>
									</div>
									<div className='ml-4'>
										<div className='text-sm font-medium text-white'>{product.name}</div>
									</div>
								</div>
							</td>
							<td className='px-6 py-4 whitespace-nowrap'>
								<div className='text-sm text-gray-300'>${product.price.toFixed(2)}</div>
							</td>
							<td className='px-6 py-4 whitespace-nowrap'>
								<div className='text-sm text-gray-300'>{product.category}</div>
							</td>
							<td className='px-6 py-4 whitespace-nowrap'>
								<button
									onClick={() => toggleFeaturedProduct(product._id)}
									className={`p-1 rounded-full ${
										product.isFeatured ? "bg-yellow-400 text-gray-900" : "bg-gray-600 text-gray-300"
									} hover:bg-yellow-500 transition-colors duration-200`}
								>
									<Star className='h-5 w-5' />
								</button>
								{product.pushPriority > 0 && (
									<span className='ml-2 rounded-full bg-emerald-600 px-2 py-1 text-xs font-semibold text-white'>
										Push {product.pushPriority}
									</span>
								)}
							</td>
							<td className='px-6 py-4 whitespace-nowrap text-sm font-medium'>
								<div className='flex flex-col gap-2'>
									<div className='flex items-center gap-2'>
										<input
											type='number'
											min='0'
											value={inventoryDraft[product._id]?.pushPriority ?? product.pushPriority ?? 0}
											onChange={(e) => setDraftField(product._id, 'pushPriority', Number(e.target.value))}
											className='w-20 rounded-md border border-gray-600 bg-gray-700 px-2 py-1 text-xs text-white'
										/>
										<button
											onClick={() =>
												updatePushPriority(
													product._id,
													inventoryDraft[product._id]?.pushPriority ?? product.pushPriority ?? 0
												)
											}
											className='rounded-md bg-emerald-600 px-2 py-1 text-xs font-semibold text-white hover:bg-emerald-500'
										>
											Save Push
										</button>
									</div>

									<div className='flex items-center gap-2'>
										<input
											type='number'
											min='0'
											value={inventoryDraft[product._id]?.stock ?? product.stock ?? 0}
											onChange={(e) => setDraftField(product._id, 'stock', Number(e.target.value))}
											className='w-20 rounded-md border border-gray-600 bg-gray-700 px-2 py-1 text-xs text-white'
										/>
										<input
											type='number'
											min='0'
											value={inventoryDraft[product._id]?.lowStockThreshold ?? product.lowStockThreshold ?? 0}
											onChange={(e) =>
												setDraftField(product._id, 'lowStockThreshold', Number(e.target.value))
											}
											className='w-20 rounded-md border border-gray-600 bg-gray-700 px-2 py-1 text-xs text-white'
										/>
										<button
											onClick={() =>
												updateInventory(product._id, {
													stock: inventoryDraft[product._id]?.stock ?? product.stock ?? 0,
													lowStockThreshold:
														inventoryDraft[product._id]?.lowStockThreshold ?? product.lowStockThreshold ?? 0,
												})
											}
											className='rounded-md bg-emerald-600 px-2 py-1 text-xs font-semibold text-white hover:bg-emerald-500'
										>
											Save Stock
										</button>
									</div>

									{(product.stock ?? 0) <= (product.lowStockThreshold ?? 0) && (
										<p className='text-xs font-semibold text-red-400'>Low stock warning</p>
									)}

									<button
										onClick={() => deleteProduct(product._id)}
										className='text-red-400 hover:text-red-300'
									>
										<Trash className='h-5 w-5' />
									</button>
								</div>
							</td>
						</tr>
					))}
				</tbody>
			</table>
		</motion.div>
	);
};
export default ProductsList;
