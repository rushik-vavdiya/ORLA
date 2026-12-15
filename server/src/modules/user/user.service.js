import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'
import { ApiError } from '../../utils/ApiError.js'
import User from './user.model.js'
import Session from '../auth/session.model.js'
import { uploadToCloudinary, deleteFromCloudinary } from '../upload/upload.service.js'
import { logger } from '../../config/logger.js'

// Escapes special characters so the search text is matched literally
const escapeRegex = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export const createCustomer = async ({ name, email, password }) => {
  const normalizedEmail = email.trim().toLowerCase()

  const existingUser = await User.findByEmail(normalizedEmail)

  if (existingUser) {
    throw new ApiError(409, 'An account with this email already exists')
  }

  const hashedPassword = await bcrypt.hash(password, 12)

  const user = await User.create({
    name,
    email: normalizedEmail,
    password: hashedPassword,
    role: 'customer'
  })

  return user
}

export const getUserById = async userId => {
  const user = await User.findById(userId).select('-password')

  if (!user) {
    throw new ApiError(404, 'User not found')
  }

  return user
}

// Blocks (status "blocked") or unblocks (status "active") a user.
// Admin accounts cannot be changed, and you cannot change your own.
export const changeUserStatus = async ({ userId, adminId, status }) => {
  if (!mongoose.isValidObjectId(userId)) {
    throw new ApiError(400, 'Invalid user ID')
  }

  if (userId === adminId.toString()) {
    throw new ApiError(400, 'You cannot change your own account status')
  }

  const currentStatus = status === 'blocked' ? 'active' : 'blocked'
  const session = await mongoose.startSession()

  try {
    let user = null

    // Both steps succeed together or none of them is saved
    await session.withTransaction(async () => {
      user = await User.findOneAndUpdate(
        { _id: userId, role: mongoose.trusted({ $ne: 'admin' }), status: currentStatus },
        { $set: { status } },
        { new: true, runValidators: true, session }
      )

      if (!user) {
        throw new ApiError(404, `User not found or already ${status === 'blocked' ? 'blocked' : 'active'}`)
      }

      // A blocked user is logged out everywhere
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

export const getUsers = async ({
  page,
  limit,
  search,
  role,
  status,
  sortBy,
  order
}) => {
  const skip = (page - 1) * limit

  const filter = {}

  if (role) {
    filter.role = role
  }

  if (status) {
    filter.status = status
  }

  if (search) {
    filter.name = { $regex: escapeRegex(search), $options: 'i' }
  }

  const sort = {
    [sortBy]: order === 'asc' ? 1 : -1,
    _id: -1
  }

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


// Checks the current password, saves the new one and logs the user out everywhere
export const changePassword = async ({ userId, currentPassword, newPassword }) => {
  const user = await User.findById(userId).select('+password')

  if (!user) {
    throw new ApiError(404, 'User not found')
  }

  // Google-only accounts have no password to change
  if (!user.password) {
    throw new ApiError(400, 'This account signs in with Google and has no password')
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


const toProfileUser = user => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  avatar: user.profileImage?.url ?? null
})

// Removes an image we uploaded earlier; a failure here must not fail the request
const removeStoredAvatar = async publicId => {
  if (!publicId) return

  try {
    await deleteFromCloudinary(publicId)
  } catch (error) {
    logger.error({ err: error, publicId }, 'Failed to delete previous profile photo')
  }
}

// Adds or replaces the profile photo
export const updateProfilePhoto = async ({ userId, file }) => {
  if (!file?.buffer) {
    throw new ApiError(400, 'Profile photo is required')
  }

  const user = await User.findById(userId)

  if (!user) {
    throw new ApiError(404, 'User not found')
  }

  const uploaded = await uploadToCloudinary(file.buffer, 'markethub/users')
  const oldPublicId = user.profileImage?.publicId

  try {
    user.profileImage = { url: uploaded.url, publicId: uploaded.publicId }
    await user.save()
  } catch (error) {
    await removeStoredAvatar(uploaded.publicId)
    throw error
  }

  await removeStoredAvatar(oldPublicId)

  return toProfileUser(user)
}

export const removeProfilePhoto = async userId => {
  const user = await User.findById(userId)

  if (!user) {
    throw new ApiError(404, 'User not found')
  }

  const oldPublicId = user.profileImage?.publicId

  user.profileImage = { url: null, publicId: null }
  await user.save()
  await removeStoredAvatar(oldPublicId)

  return toProfileUser(user)
}
