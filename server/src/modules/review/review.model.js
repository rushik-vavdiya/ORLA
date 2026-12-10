import { Schema, model } from 'mongoose';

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
		images: {
			type: [String],
			default: [],
		},
		video: {
			type: String,
			default: '',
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