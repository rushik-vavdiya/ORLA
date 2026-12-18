import { Router } from "express";

import authRoutes from "../modules/auth/auth.routes.js";
import userRoutes from "../modules/user/user.routes.js";
import sellerRoutes from "../modules/seller/seller.routes.js";
import deliveryRoutes from "../modules/delivery/delivery.routes.js";
import sellerReviewRoutes from "../modules/seller-reviews/seller-review.routes.js";
import categoryRoutes from "../modules/category/category.routes.js";
import productRoutes from "../modules/product/product.routes.js";
import productReviewRoutes from "../modules/product-reviews/product-review.routes.js";
import cartRoutes from "../modules/cart/cart.routes.js";
import orderRoutes from "../modules/order/order.routes.js";
import reviewRoutes from "../modules/review/review.routes.js";
import wishlistRoutes from "../modules/wishlist/wishlist.routes.js";
import variantRoutes from "../modules/variants/variant.routes.js";
import addressRoutes from "../modules/address/address.routes.js";
import adminRoutes from "../modules/admin/admin.routes.js";
import contactRoutes from "../modules/contact/contact.routes.js";
import newsletterRoutes from "../modules/newsletter/newsletter.routes.js";
import paymentRoutes from "../modules/payment/payment.routes.js";
import locationRoutes from "../modules/location/location.routes.js";

const router = Router();

// Mount each module under /api/v1/...
router.use("/locations", locationRoutes);
router.use("/auth", authRoutes);
router.use("/users", userRoutes);
router.use("/sellers", sellerRoutes);
router.use("/delivery", deliveryRoutes);
router.use("/seller-reviews", sellerReviewRoutes);
router.use("/products", productRoutes);
router.use("/product-reviews", productReviewRoutes);
router.use("/categories", categoryRoutes);
router.use("/cart", cartRoutes);
router.use("/orders", orderRoutes);
router.use("/reviews", reviewRoutes);
router.use("/wishlist", wishlistRoutes);
router.use("/variants", variantRoutes);
router.use("/addresses", addressRoutes);
router.use("/admin", adminRoutes);
router.use("/contacts", contactRoutes);
router.use("/newsletter", newsletterRoutes);
router.use("/payments", paymentRoutes);

export default router;
