import Subscriber from "../models/subscriber.model.js";

export const subscribe = async (req, res) => {
	try {
		const { email } = req.body;

		if (!email || !email.includes("@")) {
			return res.status(400).json({ message: "Please provide a valid email address" });
		}

		const normalizedEmail = email.trim().toLowerCase();
		if (!normalizedEmail.includes("@")) {
			return res.status(400).json({ message: "Please provide a valid email address" });
		}

		const existingSubscriber = await Subscriber.findOne({ email: normalizedEmail });
		if (existingSubscriber) {
			return res.status(200).json({ message: "You are already subscribed" });
		}

		await Subscriber.create({ email: normalizedEmail });

		return res.status(201).json({ message: "Subscription successful" });
	} catch (error) {
		console.log("Error in subscribe controller", error.message);
		return res.status(500).json({ message: "Server error" });
	}
};