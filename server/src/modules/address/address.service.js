import mongoose from 'mongoose'
import Address from './address.model.js'
import { ApiError } from '../../utils/ApiError.js'

const MAX_ADDRESSES = 10

// Only one address can be the default, so remove "default" from all the others
const makeDefault = async (userId, addressId) => {
  const otherDefaults = {
    userId: userId,
    isDefault: true,
    _id: mongoose.trusted({ $ne: addressId }) // $ne means "not equal"
  }

  await Address.updateMany(otherDefaults, { $set: { isDefault: false } })
}

// Finds one address of this user (orders also use this)
export const getUserAddress = async ({ addressId, userId, session = null }) => {
  const address = await Address.findOne({ _id: addressId, userId: userId }).session(session)

  if (!address) {
    throw new ApiError(404, 'Delivery address not found')
  }

  return address
}

// All addresses of the user: default first, then newest first
export const getAddresses = async userId => {
  const addresses = await Address.find({ userId: userId })
    .sort({ isDefault: -1, createdAt: -1 })
    .lean()

  return addresses
}

export const getAddressById = async ({ addressId, userId }) => {
  const address = await getUserAddress({ addressId, userId })

  return address.toObject()
}

export const createAddress = async ({ userId, addressData }) => {
  const count = await Address.countDocuments({ userId: userId })

  if (count >= MAX_ADDRESSES) {
    throw new ApiError(400, `You can save up to ${MAX_ADDRESSES} addresses`)
  }

  // The first address is always the default
  let isDefault = false

  if (count === 0 || addressData.isDefault === true) {
    isDefault = true
  }

  const address = await Address.create({
    ...addressData,
    userId: userId,
    isDefault: isDefault
  })

  if (address.isDefault) {
    await makeDefault(userId, address._id)
  }

  return address.toObject()
}

export const updateAddress = async ({ addressId, userId, updateData }) => {
  const address = await getUserAddress({ addressId, userId })

  address.set(updateData)
  await address.save()

  if (address.isDefault) {
    await makeDefault(userId, address._id)
  }

  return address.toObject()
}

export const deleteAddress = async ({ addressId, userId }) => {
  const address = await getUserAddress({ addressId, userId })

  await address.deleteOne()

  // If the default was deleted, the newest address becomes the default
  if (address.isDefault) {
    await Address.findOneAndUpdate(
      { userId: userId },
      { $set: { isDefault: true } },
      { sort: { createdAt: -1 } }
    )
  }

  return address.toObject()
}
