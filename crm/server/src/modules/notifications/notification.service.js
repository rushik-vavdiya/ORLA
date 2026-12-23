import { Notification } from "./notification.model.js";
import { bus, emit } from "../../utils/bus.js";
import { runWithTenant } from "../../utils/tenantContext.js";
import { paginate } from "../../utils/pagination.js";
import { logger } from "../../config/logger.js";

const REF_KEYS = ["contactId", "dealId", "ticketId", "activityId", "orderId", "campaignId"];
export const present = (n) => ({ id: String(n._id), userId: String(n.userId), kind: n.kind, title: n.title, refs: n.refs ?? {}, read: !!n.readAt, createdAt: n.createdAt });

let attached = false;
/** Anything emitting "notification" ({userId, kind, title, ...ids}) is stored, then pushed live as "notification.created". */
export function attachNotifications() {
  if (attached) return;
  attached = true;
  bus.on("notification", (p) => {
    if (!p.userId || !p.title) return;
    runWithTenant(p.tenantId, async () => {
      const n = await Notification.create({ userId: p.userId, kind: String(p.kind ?? "info").slice(0, 40), title: String(p.title).slice(0, 300), refs: Object.fromEntries(REF_KEYS.filter((k) => p[k]).map((k) => [k, String(p[k])])) });
      emit("notification.created", p.tenantId, present(n));
    }).catch((err) => logger.error({ err: err.message }, "notification failed"));
  });
}

export async function listMine(userId, { limit = 20, cursor, unread } = {}) {
  const filter = { userId, ...(unread && { readAt: null }) };
  const [page, unreadCount] = await Promise.all([paginate(Notification, { filter, limit, cursor }), Notification.countDocuments({ userId, readAt: null })]);
  return { data: page.items.map(present), nextCursor: page.nextCursor, unread: unreadCount };
}

/** Marks some (or all) of the user's notifications read. Only ever touches the caller's own. */
export async function markRead(userId, { ids, all }) {
  const f = { userId, readAt: null, ...(all ? {} : { _id: { $in: ids } }) };
  const r = await Notification.updateMany(f, { $set: { readAt: new Date() } });
  return { updated: r.modifiedCount, unread: await Notification.countDocuments({ userId, readAt: null }) };
}
