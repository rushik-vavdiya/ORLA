import mongoose from 'mongoose'
import Address from './address.model.js'
import { ApiError } from '../../utils/ApiError.js'

const MAX_ADDRESSES = 10

// Makes one address the user's only default
const makeDefault = (userId, addressId) =>
  Address.updateMany(
    { userId, isDefault: true, _id: mongoose.trusted({ $ne: addressId }) },
    { $set: { isDefault: false } }
  )

// Used by other modules (orders): the user's own address, or a 404
export const getUserAddress = async ({ addressId, userId, session = null }) => {
  const address = await Address.findOne({ _id: addressId, userId }).session(session)

  if (!address) {
    throw new ApiError(404, 'Delivery address not found')
  }

  return address
}

export const getAddresses = userId =>
  Address.find({ userId }).sort({ isDefault: -1, createdAt: -1 }).lean()

export const getAddressById = async ({ addressId, userId }) => {
  const address = await getUserAddress({ addressId, userId })
  return address.toObject()
}

export const createAddress = async ({ userId, addressData }) => {
  const count = await Address.countDocuments({ userId })

  if (count >= MAX_ADDRESSES) {
    throw new ApiError(400, `You can save up to ${MAX_ADDRESSES} addresses`)
  }

  // The first address is always the default
  const address = await Address.create({
    ...addressData,
    userId,
    isDefault: count === 0 || addressData.isDefault === true
  })

  if (address.isDefault) await makeDefault(userId, address._id)

  return address.toObject()
}

export const updateAddress = async ({ addressId, userId, updateData }) => {
  const address = await getUserAddress({ addressId, userId })

  address.set(updateData)
  await address.save()

  if (address.isDefault) await makeDefault(userId, address._id)

  return address.toObject()
}

export const deleteAddress = async ({ addressId, userId }) => {
  const address = await getUserAddress({ addressId, userId })

  await address.deleteOne()

  // Deleting the default hands the role to the newest remaining address
  if (address.isDefault) {
    await Address.findOneAndUpdate(
      { userId },
      { $set: { isDefault: true } },
      { sort: { createdAt: -1 } }
    )
  }

  return address.toObject()
}
