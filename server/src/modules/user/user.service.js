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

const PASSWORD_SALT_ROUNDS = 12
const MONGOOSE_DUPLICATE_KEY_CODE = 11000

// Escapes special regex characters so search text is matched literally.
const escapeRegex = (text) => {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

// Loads a user by id or throws when the user does not exist.
const findUser = async (userId) => {
  const user = await User.findById(userId)

  if (!user) {
    throw new ApiError(404, 'User not found')
  }

  return user
}

// Returns which status the user must have now before applying the target status.
const getStatusChangeRequirements = (targetStatus) => {
  if (targetStatus === 'blocked') {
    return {
      requiredCurrentStatus: 'active',
      alreadyHasTargetStatusLabel: 'blocked'
    }
  }

  return {
    requiredCurrentStatus: 'blocked',
    alreadyHasTargetStatusLabel: 'active'
  }
}

// Builds the MongoDB filter for the admin user list.
const buildUsersListFilter = ({ search, role, status }) => {
  const filter = {}

  if (role) {
    filter.role = role
  }

  if (status) {
    filter.status = status
  }

  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i')
    filter.$or = [{ name: pattern }, { email: pattern }]
  }

  return filter
}

// Builds the MongoDB sort order for the admin user list.
const buildUsersListSort = ({ sortBy, order }) => {
  const sort = {}
  const sortDirection = order === 'asc' ? 1 : -1

  sort[sortBy] = sortDirection
  sort._id = -1

  return sort
}

// Shapes a user document into the profile object sent to the client.
const formatProfileForClient = (user) => {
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

// Returns the Cloudinary public id for the user's profile image, if any.
const getProfileImagePublicId = (user) => {
  if (user.profileImage) {
    return user.profileImage.publicId
  }

  return null
}

// Deletes a profile image from Cloudinary and logs failures without throwing.
const removeStoredAvatar = async (publicId) => {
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

// Ends every active login session for a user, optionally inside a transaction.
const revokeActiveSessions = async (userId, mongooseSession = null) => {
  const updateOptions = {}

  if (mongooseSession) {
    updateOptions.session = mongooseSession
  }

  await Session.updateMany(
    { user: userId, revokedAt: null },
    { $set: { revokedAt: new Date() } },
    updateOptions
  )
}

// Creates a new customer account with a hashed password.
export const createCustomer = async ({ name, email, password }) => {
  const normalizedEmail = email.trim().toLowerCase()

  const existingUser = await User.findByEmail(normalizedEmail)

  if (existingUser) {
    throw new ApiError(409, 'An account with this email already exists')
  }

  const hashedPassword = await bcrypt.hash(password, PASSWORD_SALT_ROUNDS)

  const user = await User.create({
    name,
    email: normalizedEmail,
    password: hashedPassword,
    role: 'customer'
  })

  return user
}

// Returns a user by id without the password field.
export const getUserById = async (userId) => {
  const user = await User.findById(userId).select('-password')

  if (!user) {
    throw new ApiError(404, 'User not found')
  }

  return user
}

// Updates the signed-in user's name and email.
export const updateUserProfile = async ({ userId, name, email }) => {
  const user = await findUser(userId)
  const normalizedEmail = email.trim().toLowerCase()

  const existingUser = await User.findByEmail(normalizedEmail)

  if (existingUser && existingUser._id.toString() !== user._id.toString()) {
    throw new ApiError(409, 'An account with this email already exists')
  }

  user.name = name
  user.email = normalizedEmail

  try {
    await user.save()
  } catch (error) {
    if (error.code === MONGOOSE_DUPLICATE_KEY_CODE) {
      throw new ApiError(409, 'An account with this email already exists')
    }

    throw error
  }

  return formatProfileForClient(user)
}

// Admin: blocks or unblocks a user and revokes sessions when blocking.
export const changeUserStatus = async ({ userId, adminId, status }) => {
  if (!mongoose.isValidObjectId(userId)) {
    throw new ApiError(400, 'Invalid user ID')
  }

  if (userId === adminId.toString()) {
    throw new ApiError(400, 'You cannot change your own account status')
  }

  const { requiredCurrentStatus, alreadyHasTargetStatusLabel } =
    getStatusChangeRequirements(status)

  const session = await mongoose.startSession()

  try {
    let updatedUser = null

    await session.withTransaction(async () => {
      updatedUser = await User.findOneAndUpdate(
        {
          _id: userId,
          role: mongoose.trusted({ $ne: 'admin' }),
          status: requiredCurrentStatus
        },
        { $set: { status: status } },
        { new: true, runValidators: true, session }
      )

      if (!updatedUser) {
        throw new ApiError(
          404,
          `User not found or already ${alreadyHasTargetStatusLabel}`
        )
      }

      if (status === 'blocked') {
        await revokeActiveSessions(userId, session)
      }
    })

    return updatedUser
  } finally {
    await session.endSession()
  }
}

// Admin: returns a paginated, filterable list of users.
export const getUsers = async ({
  page,
  limit,
  search,
  role,
  status,
  sortBy,
  order
}) => {
  const filter = buildUsersListFilter({ search, role, status })
  const sort = buildUsersListSort({ sortBy, order })
  const skip = (page - 1) * limit

  const [users, totalUsers] = await Promise.all([
    User.find(filter)
      .select('name email role status profileImage createdAt')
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

// Changes the user's password and revokes other active sessions.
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

  const isCurrentPasswordCorrect = await bcrypt.compare(
    currentPassword,
    user.password
  )

  if (!isCurrentPasswordCorrect) {
    throw new ApiError(400, 'Current password is incorrect')
  }

  user.password = await bcrypt.hash(newPassword, PASSWORD_SALT_ROUNDS)
  await user.save()

  await revokeActiveSessions(userId)
}

// Uploads a new profile photo and removes the previous one from storage.
export const updateProfilePhoto = async ({ userId, file }) => {
  if (!file || !file.buffer) {
    throw new ApiError(400, 'Profile photo is required')
  }

  const user = await findUser(userId)
  const image = await uploadToCloudinary(file.buffer, 'markethub/users')
  const previousPublicId = getProfileImagePublicId(user)

  try {
    user.profileImage = { url: image.url, publicId: image.publicId }
    await user.save()
  } catch (error) {
    await removeStoredAvatar(image.publicId)
    throw error
  }

  await removeStoredAvatar(previousPublicId)

  return formatProfileForClient(user)
}

// Clears the user's profile photo and deletes it from storage.
export const removeProfilePhoto = async (userId) => {
  const user = await findUser(userId)
  const previousPublicId = getProfileImagePublicId(user)

  user.profileImage = { url: null, publicId: null }
  await user.save()
  await removeStoredAvatar(previousPublicId)

  return formatProfileForClient(user)
}