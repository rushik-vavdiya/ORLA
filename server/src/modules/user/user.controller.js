import { asyncHandler } from "../../utils/asyncHandler.js";
import {
  createCustomer,
  getUserById,
  changeUserStatus,
  getUsers,
  changePassword,
  updateUserProfile,
  updateProfilePhoto,
  removeProfilePhoto,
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

export const updateMyProfileController = asyncHandler(async (req, res) => {
  const user = await updateUserProfile({
    userId: req.auth.userId,
    ...req.validated.body,
  });

  sendResponse(req, res, 200, "Profile details updated successfully", { user });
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

export const changePasswordController = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.validated.body;

  await changePassword({
    userId: req.auth.userId,
    currentPassword,
    newPassword,
  });

  return sendResponse(req, res, 200, "Password changed successfully", null);
});

export const updateProfilePhotoController = asyncHandler(async (req, res) => {
  const user = await updateProfilePhoto({
    userId: req.auth.userId,
    file: req.file,
  });

  return sendResponse(req, res, 200, "Profile photo updated successfully", { user });
});

export const removeProfilePhotoController = asyncHandler(async (req, res) => {
  const user = await removeProfilePhoto(req.auth.userId);

  return sendResponse(req, res, 200, "Profile photo removed successfully", { user });
});
