import mongoose from "mongoose";

/**
 * A message from the public contact form.
 * Admin replies by email; repliedAt marks when that happened.
 */
const contactSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    name: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
    },
    whatsappNumber: {
      type: String,
      trim: true,
      maxlength: 25,
    },
    about: {
      type: String,
      enum: [
        "An order",
        "Shopping on ORLA",
        "Selling on ORLA",
        "Something else",
      ],
      required: true,
    },
    message: {
      type: String,
      required: true,
    },
    // When an admin last answered by email
    repliedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

const Contact = mongoose.model("Contact", contactSchema);

export default Contact;