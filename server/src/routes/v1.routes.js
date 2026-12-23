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
import siteSettingsRoutes from "../modules/site-settings/site-settings.routes.js";
import crmRoutes from "../modules/crm/crm.routes.js";
import siteSeoRoutes from "../modules/site-seo/site-seo.routes.js";

const router = Router();

router.use("/admin", adminRoutes);
router.use("/auth", authRoutes);
router.use("/users", userRoutes);
router.use("/sellers", sellerRoutes);
router.use("/delivery", deliveryRoutes);

router.use("/products", productRoutes);
router.use("/categories", categoryRoutes);
router.use("/variants", variantRoutes);


router.use("/wishlist", wishlistRoutes);
router.use("/cart", cartRoutes);

router.use("/orders", orderRoutes);
router.use("/payments", paymentRoutes);

router.use("/addresses", addressRoutes);
router.use("/locations", locationRoutes);
router.use("/site-settings", siteSettingsRoutes);
router.use("/crm", crmRoutes);
router.use("/seo", siteSeoRoutes);
router.use("/newsletter", newsletterRoutes);
router.use("/contacts", contactRoutes);

router.use("/product-reviews", productReviewRoutes);
router.use("/seller-reviews", sellerReviewRoutes);
router.use("/reviews", reviewRoutes);

export default router;
