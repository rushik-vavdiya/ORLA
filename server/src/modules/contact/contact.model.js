import mongoose from 'mongoose';



const contactSchema = new mongoose.Schema(
  {
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
    },
    name: {
        type: String,
        required: true,
    },
    email: {
        type: String,
        required: true,
    },
    about: {
        type: String,
        enum: ['An order', 'Shopping on ORLA', 'Selling on ORLA', 'Something else'],
        required: true,
    },
    message: {
        type: String,
        required: true,
    },
  },
  {
    timestamps: true,
  }
);

const Contact = mongoose.model('Contact', contactSchema);

export default Contact;