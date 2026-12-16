import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'
import { ApiError } from '../../utils/ApiError.js'
import User from './user.model.js'
import Session from '../auth/session.model.js'
import {
  uploadToCloudinary,
  deleteFromCloudinary
} from '../upload/upload.service.js'
import { logger } from '../../config/logger.js'

// Makes characters like . * ? normal text, so a search matches them as typed
const escapeRegex = value => {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

const findUser = async userId => {
  const user = await User.findById(userId)

  if (!user) {
    throw new ApiError(404, 'User not found')
  }

  return user
}

export const createCustomer = async ({ name, email, password }) => {
  const cleanEmail = email.trim().toLowerCase()

  const existingUser = await User.findByEmail(cleanEmail)

  if (existingUser) {
    throw new ApiError(409, 'An account with this email already exists')
  }

  // Never save the real password, only its hash
  const hashedPassword = await bcrypt.hash(password, 12)

  const user = await User.create({
    name,
    email: cleanEmail,
    password: hashedPassword,
    role: 'customer'
  })

  return user
}

export const getUserById = async userId => {
  const user = await User.findById(userId).select('-password') // everything except password

  if (!user) {
    throw new ApiError(404, 'User not found')
  }

  return user
}

export const updateUserProfile = async ({ userId, name, email }) => {
  const user = await findUser(userId)
  const cleanEmail = email.trim().toLowerCase()

  const existingUser = await User.findByEmail(cleanEmail)

  if (existingUser && existingUser._id.toString() !== user._id.toString()) {
    throw new ApiError(409, 'An account with this email already exists')
  }

  user.name = name
  user.email = cleanEmail

  try {
    await user.save()
  } catch (error) {
    if (error.code === 11000) {
      throw new ApiError(409, 'An account with this email already exists')
    }

    throw error
  }

  return toProfileUser(user)
}

// Admin: block or unblock a user (status is 'blocked' or 'active')
export const changeUserStatus = async ({ userId, adminId, status }) => {
  if (!mongoose.isValidObjectId(userId)) {
    throw new ApiError(400, 'Invalid user ID')
  }

  if (userId === adminId.toString()) {
    throw new ApiError(400, 'You cannot change your own account status')
  }

  // To block, the user must be active now. To unblock, the user must be blocked now.
  let currentStatus = 'blocked'
  let alreadyStatus = 'active'

  if (status === 'blocked') {
    currentStatus = 'active'
    alreadyStatus = 'blocked'
  }

  // A transaction: all the steps are saved together, or none of them
  const session = await mongoose.startSession()

  try {
    let user = null

    await session.withTransaction(async () => {
      user = await User.findOneAndUpdate(
        {
          _id: userId,
          role: mongoose.trusted({ $ne: 'admin' }),
          status: currentStatus
        },
        { $set: { status: status } },
        { new: true, runValidators: true, session }
      )

      if (!user) {
        throw new ApiError(404, `User not found or already ${alreadyStatus}`)
      }

      if (status === 'blocked') {
        await Session.updateMany(
          { user: userId, revokedAt: null },
          { $set: { revokedAt: new Date() } },
          { session }
        )
      }
    })

    return user
  } finally {
    await session.endSession()
  }
}

// Admin: list of users with search, filters and pages
export const getUsers = async ({
  page,
  limit,
  search,
  role,
  status,
  sortBy,
  order
}) => {
  const filter = {}

  if (role) {
    filter.role = role
  }

  if (status) {
    filter.status = status
  }

  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i') // i = ignore capitals
    filter.$or = [{ name: pattern }, { email: pattern }]
  }

  // 1 = smallest first, -1 = biggest first
  const sort = {}
  sort[sortBy] = order === 'asc' ? 1 : -1
  sort._id = -1

  const skip = (page - 1) * limit

  const [users, totalUsers] = await Promise.all([
    User.find(filter)
      .select('name email role status createdAt')
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    User.countDocuments(filter)
  ])

  return {
    users,
    pagination: {
      page,
      limit,
      totalUsers,
      totalPages: Math.ceil(totalUsers / limit),
      hasNextPage: page * limit < totalUsers,
      hasPrevPage: page > 1
    }
  }
}

export const changePassword = async ({
  userId,
  currentPassword,
  newPassword
}) => {
  const user = await User.findById(userId).select('+password')

  if (!user) {
    throw new ApiError(404, 'User not found')
  }

  if (!user.password) {
    throw new ApiError(
      400,
      'This account signs in with Google and has no password'
    )
  }

  const matches = await bcrypt.compare(currentPassword, user.password)

  if (!matches) {
    throw new ApiError(400, 'Current password is incorrect')
  }

  user.password = await bcrypt.hash(newPassword, 12)
  await user.save()

  await Session.updateMany(
    { user: userId, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  )
}

const toProfileUser = user => {
  let avatar = null

  if (user.profileImage && user.profileImage.url) {
    avatar = user.profileImage.url
  }

  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    avatar: avatar
  }
}

const getAvatarId = user => {
  if (user.profileImage) {
    return user.profileImage.publicId
  }

  return null
}

// Deletes an old photo. If this fails we only write it in the log.
const removeStoredAvatar = async publicId => {
  if (!publicId) {
    return
  }

  try {
    await deleteFromCloudinary(publicId)
  } catch (error) {
    logger.error(
      { err: error, publicId },
      'Failed to delete previous profile photo'
    )
  }
}

export const updateProfilePhoto = async ({ userId, file }) => {
  if (!file || !file.buffer) {
    throw new ApiError(400, 'Profile photo is required')
  }

  const user = await findUser(userId)
  const image = await uploadToCloudinary(file.buffer, 'markethub/users')
  const oldPublicId = getAvatarId(user)

  try {
    user.profileImage = { url: image.url, publicId: image.publicId }
    await user.save()
  } catch (error) {
    await removeStoredAvatar(image.publicId)
    throw error
  }

  await removeStoredAvatar(oldPublicId)

  return toProfileUser(user)
}

export const removeProfilePhoto = async userId => {
  const user = await findUser(userId)
  const oldPublicId = getAvatarId(user)

  user.profileImage = { url: null, publicId: null }
  await user.save()
  await removeStoredAvatar(oldPublicId)

  return toProfileUser(user)
}
