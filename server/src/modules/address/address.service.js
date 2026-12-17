import mongoose from "mongoose";
import Address from "./address.model.js";
import { ApiError } from "../../utils/ApiError.js";

const MAX_ADDRESSES = 10;

/**
 * Clears isDefault on all other addresses for this user.
 * Keeps at most one default address.
 */
const unsetOtherDefaultAddresses = async (userId, addressId) => {
  const otherDefaults = {
    userId,
    isDefault: true,
    _id: mongoose.trusted({ $ne: addressId }),
  };

  await Address.updateMany(otherDefaults, { $set: { isDefault: false } });
};

/**
 * Finds one address belonging to this user.
 * Also used by the order module when creating an order.
 */
export const getUserAddress = async ({
  addressId,
  userId,
  session = null,
}) => {
  const address = await Address.findOne({ _id: addressId, userId }).session(
    session
  );

  if (!address) {
    throw new ApiError(404, "Delivery address not found");
  }

  return address;
};

/**
 * All addresses for the user: default first, then newest first.
 */
export const getAddresses = async (userId) => {
  const addresses = await Address.find({ userId })
    .sort({ isDefault: -1, createdAt: -1 })
    .lean();

  return addresses;
};

/** One address as a plain object. */
export const getAddressById = async ({ addressId, userId }) => {
  const address = await getUserAddress({ addressId, userId });
  return address.toObject();
};

/**
 * Saves a new delivery address.
 * First address (or isDefault: true) becomes the default.
 */
export const createAddress = async ({ userId, addressData }) => {
  const addressCount = await Address.countDocuments({ userId });

  if (addressCount >= MAX_ADDRESSES) {
    throw new ApiError(400, `You can save up to ${MAX_ADDRESSES} addresses`);
  }

  // Step 1: decide if this address is default
  let isDefault = false;

  if (addressCount === 0 || addressData.isDefault === true) {
    isDefault = true;
  }

  // Step 2: create
  const address = await Address.create({
    ...addressData,
    userId,
    isDefault,
  });

  // Step 3: if default, clear the flag on others
  if (address.isDefault) {
    await unsetOtherDefaultAddresses(userId, address._id);
  }

  return address.toObject();
};

/**
 * Updates an existing delivery address (must belong to the user).
 */
export const updateAddress = async ({ addressId, userId, updateData }) => {
  const address = await getUserAddress({ addressId, userId });

  address.set(updateData);
  await address.save();

  if (address.isDefault) {
    await unsetOtherDefaultAddresses(userId, address._id);
  }

  return address.toObject();
};

/**
 * Deletes an address. If it was default, promotes the newest remaining one.
 */
export const deleteAddress = async ({ addressId, userId }) => {
  const address = await getUserAddress({ addressId, userId });

  await address.deleteOne();

  if (address.isDefault) {
    await Address.findOneAndUpdate(
      { userId },
      { $set: { isDefault: true } },
      { sort: { createdAt: -1 } }
    );
  }

  return address.toObject();
};
