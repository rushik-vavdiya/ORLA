import mongoose from 'mongoose'
import Address from './address.model.js'
import { ApiError } from '../../utils/ApiError.js'

const MAX_ADDRESSES = 10

// Clears default flag on all other addresses for this user
const unsetOtherDefaultAddresses = async (userId, addressId) => {
  const otherDefaults = {
    userId: userId,
    isDefault: true,
    _id: mongoose.trusted({ $ne: addressId })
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

// One address as a plain object
export const getAddressById = async ({ addressId, userId }) => {
  const address = await getUserAddress({ addressId, userId })

  return address.toObject()
}

// Saves a new delivery address for the user
export const createAddress = async ({ userId, addressData }) => {
  const addressCount = await Address.countDocuments({ userId: userId })

  if (addressCount >= MAX_ADDRESSES) {
    throw new ApiError(400, `You can save up to ${MAX_ADDRESSES} addresses`)
  }

  let isDefault = false

  if (addressCount === 0 || addressData.isDefault === true) {
    isDefault = true
  }

  const address = await Address.create({
    ...addressData,
    userId: userId,
    isDefault: isDefault
  })

  if (address.isDefault) {
    await unsetOtherDefaultAddresses(userId, address._id)
  }

  return address.toObject()
}

// Updates an existing delivery address
export const updateAddress = async ({ addressId, userId, updateData }) => {
  const address = await getUserAddress({ addressId, userId })

  address.set(updateData)
  await address.save()

  if (address.isDefault) {
    await unsetOtherDefaultAddresses(userId, address._id)
  }

  return address.toObject()
}

// Removes an address; picks a new default if needed
export const deleteAddress = async ({ addressId, userId }) => {
  const address = await getUserAddress({ addressId, userId })

  await address.deleteOne()

  if (address.isDefault) {
    await Address.findOneAndUpdate(
      { userId: userId },
      { $set: { isDefault: true } },
      { sort: { createdAt: -1 } }
    )
  }

  return address.toObject()
}