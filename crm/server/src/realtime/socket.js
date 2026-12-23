import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { logger } from "../config/logger.js";
import { bus } from "../utils/bus.js";
import { runWithTenant } from "../utils/tenantContext.js";
import { User } from "../modules/users/user.model.js";
import { COOKIE } from "../modules/auth/user.auth.js";

/**
 * Real-time layer. A socket is authenticated once, at connection, with the same session JWT as the
 * REST API (cookie or `auth.token`), then joins exactly two rooms: its tenant and itself. Nothing a
 * client sends can choose a room. Events carry ids only; the client refetches through the normal,
 * permission-checked API, so a socket can never leak a record the user may not read.
 */

/** Bus events pushed to a tenant's connected users. */
export const LIVE_EVENTS = [
  "contact.created", "contact.updated", "contact.deleted", "contact.merged", "contact.tag_added",
  "deal.created", "deal.updated", "deal.stage_changed", "deal.deleted",
  "event.received", "task.completed", "email.received", "email.opened", "email.clicked", "campaign.sent",
  "order.placed", "order.updated", "cart.abandoned", "cart.recovered",
  "ticket.created", "ticket.updated", "ticket.sla_breached", "automation.run_completed",
];
/** Only these payload keys leave the server: ids and small facts, never names, emails or message bodies. */
const SAFE_KEYS = ["eventId", "contactId", "dealId", "ticketId", "orderId", "cartId", "activityId", "campaignId", "messageId", "number", "status", "priority", "stageId", "fromStageId", "toStageId", "changes", "kind", "type", "total", "value", "ownerId", "automationId", "runId"];
const pick = (p) => Object.fromEntries(SAFE_KEYS.filter((k) => p?.[k] !== undefined && typeof p[k] !== "object").map((k) => [k, p[k]]).concat(p?.changes ? [["changes", p.changes]] : []));

const cookieValue = (header = "", name) => header.split(";").map((s) => s.trim()).find((s) => s.startsWith(`${name}=`))?.slice(name.length + 1);

let io = null;
/** tenantId -> userId -> { name, sockets:Set, viewing:Map(socketId -> {entity,id}) } */
const presence = new Map();
const listeners = [];

export const getIo = () => io;

function roster(tenantId) {
  const t = presence.get(tenantId);
  if (!t) return [];
  return [...t].map(([id, u]) => ({ id, name: u.name, viewing: [...new Map([...u.viewing.values()].map((v) => [`${v.entity}:${v.id}`, v])).values()] }));
}
const broadcastPresence = (tenantId) => io?.to(`t:${tenantId}`).emit("presence", roster(tenantId));

export function attachSocket(httpServer) {
  io = new Server(httpServer, { path: "/socket.io", cors: { origin: env.clientUrl, credentials: true }, maxHttpBufferSize: 10_000 });

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token || cookieValue(socket.handshake.headers.cookie, COOKIE);
      if (!token) return next(new Error("unauthorized"));
      let payload;
      try { payload = jwt.verify(token, env.jwtSecret); } catch { return next(new Error("unauthorized")); }
      const u = await runWithTenant(payload.tid, () => User.findById(payload.sub).select("name role active tenantId").lean());
      if (!u || !u.active) return next(new Error("unauthorized"));
      socket.data.user = { id: String(u._id), name: u.name, role: u.role, tenantId: String(u.tenantId) };
      next();
    } catch (err) { logger.error({ err: err.message }, "socket auth failed"); next(new Error("unauthorized")); }
  });

  io.on("connection", (socket) => {
    const { id, name, tenantId } = socket.data.user;
    socket.join([`t:${tenantId}`, `u:${id}`]);
    const t = presence.get(tenantId) ?? new Map();
    presence.set(tenantId, t);
    const me = t.get(id) ?? { name, sockets: new Set(), viewing: new Map() };
    me.sockets.add(socket.id); t.set(id, me);
    socket.emit("ready", { user: { id, name }, presence: roster(tenantId) });
    broadcastPresence(tenantId);

    // "I am looking at contact X": shown as avatars on that record. Validated, rate-limited by size.
    socket.on("presence:view", (v) => {
      if (v === null) me.viewing.delete(socket.id);
      else if (v && typeof v.entity === "string" && ["contact", "deal", "ticket", "company"].includes(v.entity) && typeof v.id === "string" && /^[a-f0-9]{24}$/i.test(v.id)) me.viewing.set(socket.id, { entity: v.entity, id: v.id });
      else return;
      broadcastPresence(tenantId);
    });

    socket.on("disconnect", () => {
      me.sockets.delete(socket.id); me.viewing.delete(socket.id);
      if (!me.sockets.size) t.delete(id);
      if (!t.size) presence.delete(tenantId);
      broadcastPresence(tenantId);
    });
  });

  // bus -> sockets
  for (const name of LIVE_EVENTS) {
    const fn = (p) => io?.to(`t:${p.tenantId}`).emit("event", { name, at: Date.now(), ...pick(p) });
    bus.on(name, fn); listeners.push([name, fn]);
  }
  const onNotification = (n) => io?.to(`u:${n.userId}`).emit("notification", n);
  bus.on("notification.created", onNotification); listeners.push(["notification.created", onNotification]);
  return io;
}

/** Disconnects every socket of a user (deactivated, role changed, signed out everywhere). */
export function disconnectUser(tenantId, userId) {
  io?.in(`u:${userId}`).disconnectSockets(true);
}

export async function closeSocket() {
  for (const [n, fn] of listeners.splice(0)) bus.off(n, fn);
  presence.clear();
  if (io) { await new Promise((r) => io.close(r)); io = null; }
}
