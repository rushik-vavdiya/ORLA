import mongoose from "mongoose";
import { BadRequestError } from "./errors.js";

export const encodeCursor = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
export function decodeCursor(c) {
  try {
    const o = JSON.parse(Buffer.from(c, "base64url").toString());
    if (!mongoose.isValidObjectId(o.id)) throw new Error();
    return o;
  } catch { throw new BadRequestError("Invalid cursor"); }
}

/**
 * Keyset (cursor) pagination, newest first. Stable under inserts, no skip().
 * @param {import("mongoose").Model} Model
 * @param {{filter?:object, limit?:number, cursor?:string, sortField?:string, select?:object}} o
 *   sortField "_id" (default) or a Date field; with a Date field `select` must include it.
 * @returns {Promise<{items:object[], nextCursor:string|null}>}
 */
export async function paginate(Model, { filter = {}, limit = 25, cursor, sortField = "_id", select } = {}) {
  const conds = [filter];
  if (cursor) {
    const c = decodeCursor(cursor);
    const id = new mongoose.Types.ObjectId(c.id);
    if (sortField === "_id") conds.push({ _id: { $lt: id } });
    else {
      const v = new Date(c.v);
      if (Number.isNaN(v.getTime())) throw new BadRequestError("Invalid cursor");
      conds.push({ $or: [{ [sortField]: { $lt: v } }, { [sortField]: v, _id: { $lt: id } }] });
    }
  }
  const sort = sortField === "_id" ? { _id: -1 } : { [sortField]: -1, _id: -1 };
  const rows = await Model.find({ $and: conds }).select(select ?? {}).sort(sort).limit(limit + 1).lean();
  const items = rows.slice(0, limit);
  const last = items.at(-1);
  const nextCursor = rows.length > limit && last ? encodeCursor(sortField === "_id" ? { id: last._id } : { id: last._id, v: last[sortField] }) : null;
  return { items, nextCursor };
}
