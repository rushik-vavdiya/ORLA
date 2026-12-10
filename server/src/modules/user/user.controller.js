import { asyncHandler } from "../../utils/asyncHandler.js";
import {
  createCustomer,
  getUserById,
  changeUserStatus,
  getUsers,
} from "./user.service.js";
import { sendResponse } from "../../utils/sendResponse.js";



export const register = asyncHandler(async (req,res) => {
    const user = await createCustomer(req.validated.body);
    const safeUser = user.toObject();
    delete safeUser.password;

    sendResponse(req, res, 201, "Account created successfully", {
      user: safeUser,
    });
});



export const getMe = asyncHandler(async (req, res) => {
  const user = await getUserById(req.auth.userId);

  sendResponse(req, res, 200, "User profile retrieved successfully", { user });
});

export const block = asyncHandler(async (req, res) => {
  const user = await changeUserStatus({
    userId: req.validated.params.userId,
    adminId: req.auth.userId,
    status: "blocked",
  });

  sendResponse(req, res, 200, "User account blocked successfully", { user });
});

export const unblock = asyncHandler(async (req, res) => {
  const user = await changeUserStatus({
    userId: req.validated.params.userId,
    adminId: req.auth.userId,
    status: "active",
  });

  sendResponse(req, res, 200, "User account unblocked successfully", { user });
});

export const getUsersController = asyncHandler(async (req, res) => {
  const result = await getUsers(req.validated.query);

  return sendResponse(req, res, 200, "Users fetched successfully", result);
});