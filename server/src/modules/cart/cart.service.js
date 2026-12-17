import mongoose from "mongoose";

import Cart from "./cart.model.js";
import Product from "../product/product.model.js";
import Variant from "../variants/variant.model.js";
import { toBuyable } from "../variants/variant.service.js";
import { ApiError } from "../../utils/ApiError.js";

const PRODUCT_FIELDS =
  "title slug images status sku pricePaise compareAtPricePaise stockQuantity trackInventory";

const MONGOOSE_DUPLICATE_KEY_CODE = 11000;

/** Returns true when price is a positive whole number of paise. */
const isValidPrice = (pricePaise) => {
  return Number.isInteger(pricePaise) && pricePaise > 0;
};

/** True when two variant ids mean the same cart line (including both null/undefined). */
const isSameVariant = (firstVariantId, secondVariantId) => {
  if (firstVariantId == null || secondVariantId == null) {
    return firstVariantId == secondVariantId;
  }

  return firstVariantId.toString() === secondVariantId.toString();
};

/** Product-only row shaped like a variant for cart pricing and stock checks. */
const makeVariantFromProductOnly = (product) => {
  return {
    _id: null,
    sku: product.sku,
    pricePaise: product.pricePaise,
    compareAtPricePaise: product.compareAtPricePaise,
    stockQuantity: product.stockQuantity,
    trackInventory: product.trackInventory,
  };
};

/** Throws 400 when quantity is missing or outside 1–99. */
const assertValidQuantity = (quantity) => {
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
    throw new ApiError(400, "Quantity must be between 1 and 99");
  }
};

/** Throws when quantity is invalid or exceeds tracked stock for the buyable row. */
const validateStock = (variant, quantity) => {
  assertValidQuantity(quantity);

  if (variant.trackInventory && variant.stockQuantity < quantity) {
    throw new ApiError(409, "Insufficient stock");
  }
};

/**
 * Loads active product + correct variant (or product-level buyable).
 * Throws when ids are bad, product inactive, or variant rules are broken.
 */
const loadPurchasableProductAndVariant = async (productId, variantId) => {
  if (!mongoose.isValidObjectId(productId)) {
    throw new ApiError(400, "Invalid product or variant ID");
  }

  if (variantId != null && !mongoose.isValidObjectId(variantId)) {
    throw new ApiError(400, "Invalid product or variant ID");
  }

  const product = await Product.findOne({
    _id: productId,
    status: "active",
  }).select(PRODUCT_FIELDS);

  if (!product) {
    throw new ApiError(404, "Product not found or unavailable");
  }

  const hasVariants = await Variant.exists({ productId: productId });

  // Product without variant collection: price/stock live on the product document.
  if (!hasVariants) {
    if (variantId) {
      throw new ApiError(400, "This product has no variants");
    }

    if (!isValidPrice(product.pricePaise)) {
      throw new ApiError(400, "This product has no purchasable options");
    }

    return { product, variant: makeVariantFromProductOnly(product) };
  }

  // Product with variants: client must send variantId.
  if (!variantId) {
    throw new ApiError(400, "Variant ID is required for products with variants");
  }

  const variantFromDatabase = await Variant.findOne({
    _id: variantId,
    productId: productId,
  });

  if (!variantFromDatabase) {
    throw new ApiError(404, "Product variant not found");
  }

  const variant = toBuyable(variantFromDatabase);

  if (!isValidPrice(variant.pricePaise)) {
    throw new ApiError(400, "Product has an invalid price");
  }

  return { product, variant };
};

/** Finds the user's cart document or creates an empty one (handles duplicate-key race). */
const getOrCreateCart = async (userId) => {
  try {
    const cart = await Cart.findOneAndUpdate(
      { user: userId },
      { $setOnInsert: { user: userId, items: [] } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    return cart;
  } catch (error) {
    if (error.code === MONGOOSE_DUPLICATE_KEY_CODE) {
      const cart = await Cart.findOne({ user: userId });

      if (cart) {
        return cart;
      }
    }

    throw error;
  }
};

/** Loads cart or throws 404. Used for mutations that require an existing cart. */
const findCart = async (userId) => {
  const cart = await Cart.findOne({ user: userId });

  if (!cart) {
    throw new ApiError(404, "Cart not found");
  }

  return cart;
};

/** Finds one subdocument line inside cart.items by Mongo subdocument _id. */
const findCartItem = (cart, itemId) => {
  const item = cart.items.id(itemId);

  if (!item) {
    throw new ApiError(404, "Cart item not found");
  }

  return item;
};

/** Collects variant ObjectIds from cart lines that reference a variant. */
const collectVariantIdsFromItems = (cartItems) => {
  const variantIds = [];

  for (const item of cartItems) {
    if (item.variant) {
      variantIds.push(item.variant);
    }
  }

  return variantIds;
};

/** Map variant _id string → lean variant document for fast lookup in getCart. */
const buildVariantLookupMap = (variants) => {
  const variantLookupById = new Map();

  for (const variant of variants) {
    variantLookupById.set(variant._id.toString(), variant);
  }

  return variantLookupById;
};

/**
 * Builds one API cart line from a stored item + fresh product/variant data.
 * Returns null when the product is inactive or price is missing (line skipped in response).
 */
const buildCartLine = (item, variantLookupById) => {
  const product = item.product;

  if (!product || product.status !== "active") {
    return null;
  }

  let variant = null;

  if (item.variant == null) {
    variant = makeVariantFromProductOnly(product);
    variant.name = "";
  } else {
    const variantFromDatabase = variantLookupById.get(item.variant.toString());

    if (variantFromDatabase) {
      variant = toBuyable(variantFromDatabase);
    }
  }

  if (!variant || variant.pricePaise == null) {
    return null;
  }

  let image = null;

  if (product.images && product.images[0]) {
    image = product.images[0].url;
  }

  const hasEnoughStock =
    !variant.trackInventory || variant.stockQuantity >= item.quantity;

  return {
    itemId: item._id,
    productId: product._id,
    variantId: variant._id,
    title: product.title,
    slug: product.slug,
    image: image,
    name: variant.name,
    sku: variant.sku,
    pricePaise: variant.pricePaise,
    quantity: item.quantity,
    lineTotalPaise: variant.pricePaise * item.quantity,
    trackInventory: variant.trackInventory,
    stockQuantity: variant.stockQuantity,
    available: hasEnoughStock,
  };
};

/**
 * GET cart: populate products, batch-load variants, recompute prices and totals.
 * No cart document → empty summary (not an error).
 */
export const getCart = async (userId) => {
  const cart = await Cart.findOne({ user: userId })
    .populate({ path: "items.product", select: PRODUCT_FIELDS })
    .lean();

  if (!cart) {
    return { items: [], subtotalPaise: 0, totalItems: 0 };
  }

  const variantIds = collectVariantIdsFromItems(cart.items);

  const variants = await Variant.find({
    _id: mongoose.trusted({ $in: variantIds }),
  }).lean();

  const variantLookupById = buildVariantLookupMap(variants);

  const items = [];
  let subtotalPaise = 0;
  let totalItems = 0;

  for (const item of cart.items) {
    const line = buildCartLine(item, variantLookupById);

    if (line) {
      items.push(line);
      subtotalPaise = subtotalPaise + line.lineTotalPaise;
      totalItems = totalItems + line.quantity;
    }
  }

  return { items, subtotalPaise, totalItems };
};

/** Add product (optional variant) to cart; merge quantity when same product+variant exists. */
export const addToCart = async ({ userId, productId, variantId, quantity }) => {
  assertValidQuantity(quantity);

  const { product, variant } = await loadPurchasableProductAndVariant(
    productId,
    variantId
  );
  const cart = await getOrCreateCart(userId);

  let existingItem = null;

  for (const item of cart.items) {
    const isSameProduct = item.product.toString() === product._id.toString();
    const isMatchingVariant = isSameVariant(item.variant, variant._id);

    if (isSameProduct && isMatchingVariant) {
      existingItem = item;
      break;
    }
  }

  if (existingItem) {
    const newQuantity = existingItem.quantity + quantity;

    validateStock(variant, newQuantity);
    existingItem.quantity = newQuantity;
  } else {
    validateStock(variant, quantity);
    cart.items.push({
      product: product._id,
      variant: variant._id,
      quantity: quantity,
    });
  }

  await cart.save();

  return getCart(userId);
};

/** Update one line's quantity after re-validating stock against live catalog data. */
export const updateCartItem = async ({ userId, itemId, quantity }) => {
  const cart = await findCart(userId);
  const item = findCartItem(cart, itemId);

  const { variant } = await loadPurchasableProductAndVariant(
    item.product,
    item.variant
  );
  validateStock(variant, quantity);

  item.quantity = quantity;
  await cart.save();

  return getCart(userId);
};

/** Remove one cart subdocument by itemId. */
export const removeCartItem = async ({ userId, itemId }) => {
  if (!mongoose.isValidObjectId(itemId)) {
    throw new ApiError(400, "Invalid cart item ID");
  }

  const cart = await findCart(userId);
  const item = findCartItem(cart, itemId);

  item.deleteOne();
  await cart.save();

  return getCart(userId);
};

/** Empty items array; if no cart yet, return same shape as getCart without creating. */
export const clearCart = async (userId) => {
  const cart = await Cart.findOne({ user: userId });

  if (!cart) {
    return { items: [], subtotalPaise: 0, totalItems: 0 };
  }

  cart.items = [];
  await cart.save();

  return getCart(userId);
};