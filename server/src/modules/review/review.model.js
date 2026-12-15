import { Schema, model } from 'mongoose';

// Photos and video added to a review (stored on Cloudinary)
const reviewMediaSchema = new Schema(
	{
		kind: { type: String, enum: ['image', 'video'], required: true },
		url: { type: String, required: true },
		publicId: { type: String, required: true },
	},
	{ _id: false }
);

const reviewSchema = new Schema(
	{
		userId: {
			type: Schema.Types.ObjectId,
			ref: 'User',
			required: true,
		},
		rating: {
			type: Number,
			required: true,
			min: 1,
			max: 5,
			validate: {
				validator: Number.isInteger,
				message: 'Rating must be a whole number from 1 to 5',
			},
		},
		message: {
			type: String,
			required: true,
			trim: true,
		},
		media: {
			type: [reviewMediaSchema],
			default: [],
		},
		// Hidden reviews are not shown on the website (admin can show or hide them)
		isHidden: {
			type: Boolean,
			default: false,
		},
	},
	{ timestamps: true }
);

export default model('Review', reviewSchema);