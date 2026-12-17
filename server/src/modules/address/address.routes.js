import { Router } from "express";
import { authenticate } from "../../middlewares/auth.middleware.js";
import { validate } from "../../middlewares/validate.middleware.js";
import {
  createAddressController,
  deleteAddressController,
  getAddressByIdController,
  getAddressesController,
  updateAddressController,
} from "./address.controller.js";
import {
  addressIdSchema,
  createAddressSchema,
  updateAddressSchema,
} from "./address.validation.js";

const router = Router();

// All address routes need a signed-in user
router.use(authenticate);

router.post("/", validate(createAddressSchema, "body"), createAddressController);

router.get("/", getAddressesController);

router.get(
  "/:addressId",
  validate(addressIdSchema, "params"),
  getAddressByIdController
);

router.patch(
  "/:addressId",
  validate(addressIdSchema, "params"),
  validate(updateAddressSchema, "body"),
  updateAddressController
);

router.delete(
  "/:addressId",
  validate(addressIdSchema, "params"),
  deleteAddressController
);

export default router;
