
import { z } from "zod";

export const googleLoginSchema = z.object({
  credential: z.string().min(1).max(4096),
}).strict();

export const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(128),
}).strict();
