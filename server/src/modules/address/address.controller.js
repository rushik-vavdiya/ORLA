import { asyncHandler } from "../../utils/asyncHandler.js";
import { sendResponse } from "../../utils/sendResponse.js";
import {
  createAddress,
  deleteAddress,
  getAddressById,
  getAddresses,
  updateAddress,
} from "./address.service.js";

/** POST /addresses */
export const createAddressController = asyncHandler(async (req, res) => {
  const address = await createAddress({
    userId: req.auth.userId,
    addressData: req.validated.body,
  });

  return sendResponse(req, res, 201, "Address created successfully", address);
});

/** GET /addresses */
export const getAddressesController = asyncHandler(async (req, res) => {
  const addresses = await getAddresses(req.auth.userId);

  return sendResponse(
    req,
    res,
    200,
    "Addresses fetched successfully",
    addresses
  );
});

/** GET /addresses/:addressId */
export const getAddressByIdController = asyncHandler(async (req, res) => {
  const address = await getAddressById({
    addressId: req.validated.params.addressId,
    userId: req.auth.userId,
  });

  return sendResponse(req, res, 200, "Address fetched successfully", address);
});

/** PATCH /addresses/:addressId */
export const updateAddressController = asyncHandler(async (req, res) => {
  const address = await updateAddress({
    addressId: req.validated.params.addressId,
    userId: req.auth.userId,
    updateData: req.validated.body,
  });

  return sendResponse(req, res, 200, "Address updated successfully", address);
});

/** DELETE /addresses/:addressId */
export const deleteAddressController = asyncHandler(async (req, res) => {
  const address = await deleteAddress({
    addressId: req.validated.params.addressId,
    userId: req.auth.userId,
  });

  return sendResponse(req, res, 200, "Address deleted successfully", address);
});
