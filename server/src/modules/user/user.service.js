import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'
import { ApiError } from '../../utils/ApiError.js'
import User from './user.model.js'
import Session from '../auth/session.model.js'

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
