import { useState } from "react";
import { Mail } from "lucide-react";
import axios from "../lib/axios";

const LeadCaptureForm = () => {
	const [email, setEmail] = useState("");
	const [error, setError] = useState("");
	const [success, setSuccess] = useState("");
	const [submitting, setSubmitting] = useState(false);

	const handleSubmit = async (event) => {
		event.preventDefault();
		setError("");
		setSuccess("");

		if (!email || !email.includes("@")) {
			setError("Please enter a valid email address.");
			return;
		}

		try {
			setSubmitting(true);
			const response = await axios.post("/subscribe", { email });
			setSuccess(response.data?.message || "Subscription successful");
			setEmail("");
		} catch (requestError) {
			setError(requestError.response?.data?.message || "Unable to subscribe right now.");
		} finally {
			setSubmitting(false);
		}
	};

	return (
		<section className='mt-14 rounded-2xl border border-emerald-500/30 bg-gray-800/80 p-6 sm:p-8'>
			<div className='flex items-start gap-3'>
				<div className='rounded-full bg-emerald-500/20 p-2'>
					<Mail className='h-5 w-5 text-emerald-300' />
				</div>
				<div>
					<h3 className='text-2xl font-bold text-white'>Get launch-week offers first</h3>
					<p className='mt-2 text-gray-300'>
						Join our list for flash deals, new arrivals, and early access drops.
					</p>
				</div>
			</div>

			<form onSubmit={handleSubmit} className='mt-5 flex flex-col gap-3 sm:flex-row'>
				<input
					type='email'
					value={email}
					onChange={(event) => setEmail(event.target.value)}
					placeholder='Enter your email'
					className='w-full rounded-lg border border-gray-600 bg-gray-900 px-4 py-2.5 text-white placeholder:text-gray-400 focus:border-emerald-500 focus:outline-none'
				/>
				<button
					type='submit'
					disabled={submitting}
					className='rounded-lg bg-emerald-600 px-5 py-2.5 font-semibold text-white hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-70'
				>
					{submitting ? "Submitting..." : "Subscribe"}
				</button>
			</form>

			{error && <p className='mt-3 text-sm text-red-400'>{error}</p>}
			{success && <p className='mt-3 text-sm text-emerald-300'>{success}</p>}
		</section>
	);
};

export default LeadCaptureForm;