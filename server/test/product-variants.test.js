import assert from "node:assert/strict";
import test from "node:test";
import mongoose from "mongoose";
import Order from "../src/modules/order/order.model.js";
import Product from "../src/modules/product/product.model.js";
import Variant from "../src/modules/variants/variant.model.js";
import { createProductSchema } from "../src/modules/product/product.validation.js";
import { createVariantSchema } from "../src/modules/variants/variant.validation.js";
import { addToCartSchema } from "../src/modules/cart/cart.validation.js";

const objectId = () => new mongoose.Types.ObjectId().toString();

const productInput = {
  title: "Wool coat",
  slug: "wool-coat",
  description: "A warm coat",
  categories: [objectId()],
  pricePaise: 1000000,
};

const variantInput = {
  productId: objectId(),
  variantName: "Black/M",
  sku: "COAT-BLACK-M",
  price: 1000000,
  comparablePrice: 1200000,
  stock: 5,
};

test("a product is created without variants and has its own price", () => {
  const product = createProductSchema.parse(productInput);

  assert.equal(product.pricePaise, 1000000);
  assert.equal(
    createProductSchema.safeParse({ ...productInput, variants: [] }).success,
    false
  );
  assert.equal(Product.schema.path("variants"), undefined);
});

test("variants are validated in their own module", () => {
  assert.equal(createVariantSchema.safeParse(variantInput).success, true);
  assert.equal(
    createVariantSchema.safeParse({ ...variantInput, price: 10.5 }).success,
    false
  );
  assert.equal(
    createVariantSchema.safeParse({ ...variantInput, stock: -1 }).success,
    false
  );
});

test("the variant model needs a product, a seller and whole-paise prices", () => {
  const error = new Variant({ ...variantInput, price: 10.5 }).validateSync();

  assert.ok(error.errors.price);
  assert.ok(error.errors.sellerId);
  assert.ok(new Variant({ ...variantInput, productId: undefined }).validateSync().errors.productId);
  assert.equal(
    new Variant({
      ...variantInput,
      sellerId: objectId(),
    }).validateSync(),
    undefined
  );
});

test("a cart item can be added with or without a variant id", () => {
  const productId = objectId();

  assert.equal(addToCartSchema.safeParse({ productId, quantity: 1 }).success, true);
  assert.equal(
    addToCartSchema.safeParse({ productId, variantId: objectId(), quantity: 1 }).success,
    true
  );
});

test("an order item can be saved without a variant id", () => {
  const orderItemSchema = Order.schema.path("items").schema;

  assert.ok(orderItemSchema.path("name"));
  assert.ok(!orderItemSchema.path("variantId").isRequired);
});
