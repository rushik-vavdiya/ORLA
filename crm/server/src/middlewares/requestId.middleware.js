import { randomUUID } from "node:crypto";

export function requestId(req, res, next) {
  req.id = req.get("x-request-id")?.slice(0, 64) || randomUUID();
  res.set("X-Request-Id", req.id);
  next();
}
