import nodemailer from "nodemailer";
import { EmailConfig } from "./email.models.js";
import { decrypt } from "../../utils/crypto.js";
import { BadRequestError } from "../../utils/errors.js";

let factory = null;
/** Tests replace the transport. Pass null to restore. */
export const __setTransportFactory = (fn) => { factory = fn; };

/**
 * Returns { transport, from, replyTo, mode } for the current tenant.
 * Without SMTP settings, mail is captured in-process (dev mode): nothing leaves the machine.
 */
export async function getMailer() {
  const cfg = await EmailConfig.findOne().select("+passEnc").lean();
  const from = cfg?.fromEmail ? `${cfg.fromName ? `"${cfg.fromName.replace(/"/g, "")}" ` : ""}<${cfg.fromEmail}>` : "CRM <no-reply@crm.local>";
  if (factory) return { transport: factory(cfg), from, replyTo: cfg?.replyTo, mode: "test" };
  if (!cfg?.host) return { transport: nodemailer.createTransport({ jsonTransport: true }), from, replyTo: cfg?.replyTo, mode: "capture" };
  const transport = nodemailer.createTransport({
    host: cfg.host, port: cfg.port, secure: cfg.secure, connectionTimeout: 10_000, socketTimeout: 20_000,
    ...(cfg.user && { auth: { user: cfg.user, pass: cfg.passEnc ? decrypt(cfg.passEnc) : "" } }),
  });
  return { transport, from, replyTo: cfg.replyTo, mode: "smtp" };
}

export async function verifySmtp() {
  const { transport, mode } = await getMailer();
  if (mode === "capture") throw new BadRequestError("No SMTP server configured yet");
  await transport.verify();
  return true;
}
