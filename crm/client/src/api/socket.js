import { io } from "socket.io-client";
import { api } from "./api.js";
import { store, connected, presence, notified } from "../store/index.js";

/** Which cached lists to refresh when the server announces something. */
const REFRESH = {
  contact: ["Contacts", "Contact", "Timeline", "Segments", "Reports"], deal: ["Deals", "Timeline", "Reports"], task: ["Tasks", "Timeline"], email: ["Threads", "Timeline"], campaign: ["Campaigns"],
  order: ["Orders", "Commerce", "Contact", "Timeline", "Reports"], cart: ["Commerce"], ticket: ["Tickets", "Timeline", "Reports"], automation: ["Runs", "Automations"], event: ["Timeline", "Contact"],
};
// In production the web app reaches the API through Vercel rewrites, which carry plain HTTP (polling) but not websockets.
let socket = null;

export function connectSocket() {
  if (socket) return socket;
  socket = io({ path: "/socket.io", withCredentials: true, transports: import.meta.env.PROD ? ["polling"] : ["websocket", "polling"] });
  socket.on("connect", () => store.dispatch(connected(true)));
  socket.on("disconnect", () => store.dispatch(connected(false)));
  socket.on("ready", (m) => store.dispatch(presence(m.presence)));
  socket.on("presence", (list) => store.dispatch(presence(list)));
  socket.on("event", (e) => {
    const tags = REFRESH[e.name.split(".")[0]];
    if (tags) store.dispatch(api.util.invalidateTags(tags.map((type) => ({ type }))));
  });
  socket.on("notification", (n) => {
    store.dispatch(notified(n));
    store.dispatch(api.util.invalidateTags([{ type: "Notifications" }]));
  });
  return socket;
}
export const viewing = (entity, id) => socket?.emit("presence:view", entity ? { entity, id } : null);
export function disconnectSocket() { socket?.close(); socket = null; store.dispatch(connected(false)); }
