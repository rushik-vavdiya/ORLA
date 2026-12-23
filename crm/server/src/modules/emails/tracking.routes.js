import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { byToken, recordOpen, recordClick, unsubscribe } from "./email.service.js";
import { logger } from "../../config/logger.js";

/** Public, unauthenticated email links. The unguessable token is the credential. Mounted at /e. */
const router = Router();
// Mail clients load the pixel from other origins
router.use((req, res, next) => { res.set("Cross-Origin-Resource-Policy", "cross-origin"); next(); });
router.use(rateLimit({ windowMs: 60_000, limit: 300, standardHeaders: "draft-7", legacyHeaders: false }));

const GIF = Buffer.from("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7", "base64");
const quiet = (p) => p.catch((err) => logger.warn({ err: err.message }, "tracking write failed"));
const page = (title, body) => `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><body style="font:16px system-ui;max-width:420px;margin:12vh auto;padding:0 20px;color:#171614;background:#F6F2EB"><h1 style="font-weight:500">${title}</h1>${body}</body>`;

router.get("/o/:token.gif", async (req, res) => {
  res.set({ "Content-Type": "image/gif", "Cache-Control": "no-store, max-age=0", "Content-Length": GIF.length });
  const msg = await byToken(req.params.token).catch(() => null);
  if (msg) await quiet(recordOpen(msg));
  res.end(GIF);
});

// Only redirects to a link stored on the message at send time: never to a URL taken from the request.
router.get("/c/:token/:i", async (req, res) => {
  const msg = await byToken(req.params.token).catch(() => null);
  const url = msg?.links?.[Number(req.params.i)];
  if (!url || !/^https?:\/\//i.test(url)) return res.status(404).type("text/plain").send("Link not found");
  await quiet(recordClick(msg, Number(req.params.i)));
  res.redirect(302, url);
});

// GET shows a confirmation (mail scanners that prefetch links cannot unsubscribe people). POST performs it,
// and is what mail clients call for List-Unsubscribe one-click.
router.get("/u/:token", async (req, res) => {
  const msg = await byToken(req.params.token).catch(() => null);
  if (!msg) return res.status(404).send(page("Link not found", "<p>This unsubscribe link is not valid.</p>"));
  res.type("html").send(page("Unsubscribe", `<p>Stop receiving emails from us?</p><form method="post"><button style="font:inherit;padding:10px 18px;background:#171614;color:#F6F2EB;border:0;border-radius:6px;cursor:pointer">Yes, unsubscribe me</button></form>`));
});
router.post("/u/:token", async (req, res) => {
  const msg = await byToken(req.params.token).catch(() => null);
  if (!msg) return res.status(404).send(page("Link not found", "<p>This unsubscribe link is not valid.</p>"));
  await unsubscribe(msg);
  res.type("html").send(page("You are unsubscribed", "<p>You will not receive further marketing emails.</p>"));
});

export default router;
