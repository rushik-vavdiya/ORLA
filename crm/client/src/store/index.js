import { configureStore, createSlice } from "@reduxjs/toolkit";
import { api } from "../api/api.js";

const saved = (() => { try { return JSON.parse(localStorage.getItem("orla-crm-ui") ?? "{}"); } catch { return {}; } })();
const prefersDark = typeof matchMedia === "function" && matchMedia("(prefers-color-scheme: dark)").matches;

const ui = createSlice({
  name: "ui",
  initialState: { theme: saved.theme ?? (prefersDark ? "dark" : "light"), railCollapsed: !!saved.railCollapsed, mobileNav: false, palette: false, drawer: null /* {kind,id} */ },
  reducers: {
    setTheme: (s, { payload }) => { s.theme = payload; },
    toggleRail: (s) => { s.railCollapsed = !s.railCollapsed; },
    mobileNav: (s, { payload }) => { s.mobileNav = payload; },
    palette: (s, { payload }) => { s.palette = payload; },
    openDrawer: (s, { payload }) => { s.drawer = payload; },
    closeDrawer: (s) => { s.drawer = null; },
  },
});

/** Live state pushed over the socket: connection, who is online, new notifications. */
const live = createSlice({
  name: "live",
  initialState: { connected: false, presence: [], incoming: [] },
  reducers: {
    connected: (s, { payload }) => { s.connected = payload; },
    presence: (s, { payload }) => { s.presence = payload; },
    notified: (s, { payload }) => { s.incoming = [payload, ...s.incoming].slice(0, 20); },
  },
});

export const { setTheme, toggleRail, mobileNav, palette, openDrawer, closeDrawer } = ui.actions;
export const { connected, presence, notified } = live.actions;

export const store = configureStore({
  reducer: { [api.reducerPath]: api.reducer, ui: ui.reducer, live: live.reducer },
  middleware: (gdm) => gdm().concat(api.middleware),
});

store.subscribe(() => {
  const { theme, railCollapsed } = store.getState().ui;
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem("orla-crm-ui", JSON.stringify({ theme, railCollapsed })); } catch { /* private mode */ }
});
document.documentElement.dataset.theme = store.getState().ui.theme;
