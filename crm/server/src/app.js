import express from "express";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import mongoose from "mongoose";
import { env } from "./config/env.js";
import { requestId } from "./middlewares/requestId.middleware.js";
import { notFoundMiddleware, errorMiddleware } from "./middlewares/error.middleware.js";
import v1Router from "./modules/public/v1.routes.js";
import authRouter from "./modules/auth/auth.routes.js";
import apiKeyRouter from "./modules/apikeys/apiKey.routes.js";
import contactRouter from "./modules/contacts/contact.routes.js";
import companyRouter from "./modules/companies/company.routes.js";
import dealRouter from "./modules/deals/deal.routes.js";
import activityRouter from "./modules/activities/activity.routes.js";
import segmentRouter from "./modules/segments/segment.routes.js";
import emailRouter from "./modules/emails/email.routes.js";
import trackingRouter from "./modules/emails/tracking.routes.js";
import campaignRouter from "./modules/campaigns/campaign.routes.js";
import webhookRouter from "./modules/webhooks/webhook.routes.js";
import automationRouter from "./modules/automations/automation.routes.js";
import ticketRouter from "./modules/tickets/ticket.routes.js";
import orderRouter from "./modules/orders/order.routes.js";
import ecommerceRouter from "./modules/ecommerce/ecommerce.routes.js";
import notificationRouter from "./modules/notifications/notification.routes.js";
import searchRouter from "./modules/search/search.routes.js";
import aiRouter from "./modules/ai/ai.routes.js";
import { viewsRouter, fieldsRouter, tagsRouter, teamRouter, workspaceRouter, developersRouter } from "./modules/workspace/workspace.routes.js";
import reportRouter from "./modules/reports/report.routes.js";
import homeRouter from "./modules/home/home.routes.js";

const app = express();

app.disable("x-powered-by");
app.set("trust proxy", env.trustProxy);
app.use(requestId);
app.use(helmet());
app.use(express.json({ limit: "100kb" }));

app.get("/api/crm/v1/health", (req, res) => {
  const db = mongoose.connection.readyState === 1 ? "up" : "down";
  res.status(db === "up" ? 200 : 503).json({ ok: db === "up", service: "orla-crm", db, time: new Date().toISOString() });
});

// The zero-dependency SDK as plain ES modules, so a browser can import it (publishable keys only; it holds no secrets).
const sdkDir = fileURLToPath(new URL("../../packages/orla-crm-sdk/src", import.meta.url));
if (existsSync(sdkDir)) app.use("/sdk", express.static(sdkDir, { index: false, maxAge: "1h", setHeaders: (res) => { res.set("Access-Control-Allow-Origin", "*"); res.set("Cross-Origin-Resource-Policy", "cross-origin"); } }));

// Public email links (open pixel, click redirect, unsubscribe). Token is the credential.
app.use("/e", trackingRouter);

// Public Integration API: its own CORS rules, key auth instead of cookies.
app.use("/api/crm/v1", v1Router);

// Web app API: strict CORS to the CRM client, cookie auth.
app.use("/api/crm", cors({ origin: env.clientUrl, credentials: true }), cookieParser());
app.use("/api/crm/auth", authRouter);
app.use("/api/crm/keys", apiKeyRouter);
app.use("/api/crm/home", homeRouter);
app.use("/api/crm/contacts", contactRouter);
app.use("/api/crm/companies", companyRouter);
app.use("/api/crm/deals", dealRouter);
app.use("/api/crm/activities", activityRouter);
app.use("/api/crm/segments", segmentRouter);
app.use("/api/crm/emails", emailRouter);
app.use("/api/crm/campaigns", campaignRouter);
app.use("/api/crm/webhooks", webhookRouter);
app.use("/api/crm/automations", automationRouter);
app.use("/api/crm/tickets", ticketRouter);
app.use("/api/crm/orders", orderRouter);
app.use("/api/crm/ecommerce", ecommerceRouter);
app.use("/api/crm/reports", reportRouter);
app.use("/api/crm/notifications", notificationRouter);
app.use("/api/crm/search", searchRouter);
app.use("/api/crm/ai", aiRouter);
app.use("/api/crm/views", viewsRouter);
app.use("/api/crm/custom-fields", fieldsRouter);
app.use("/api/crm/tags", tagsRouter);
app.use("/api/crm/team", teamRouter);
app.use("/api/crm/workspace", workspaceRouter);
app.use("/api/crm/developers", developersRouter);

app.use(notFoundMiddleware);
app.use(errorMiddleware);

export default app;
