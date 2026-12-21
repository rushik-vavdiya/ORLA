import nodemailer from "nodemailer";
import { env } from "./env.js";
import { logger } from "./logger.js";

// Copied from the Auth starter. Mail settings are optional in ORLA, so when
// they are missing (or MAIL_LOG_ONLY=true) the email is printed instead.
const canSend = Boolean(env.MAIL_HOST && env.MAIL_FROM_EMAIL && env.MAIL_PASSWORD);

const transporter = canSend
  ? nodemailer.createTransport({
      host: env.MAIL_HOST,
      port: env.MAIL_PORT || 587,
      secure: env.MAIL_PORT === 465,
      auth: { user: env.MAIL_FROM_EMAIL, pass: env.MAIL_PASSWORD },
    })
  : null;

export const sendMail = async ({ to, subject, html, text }) => {
  if (env.MAIL_LOG_ONLY || !transporter) {
    logger.info(`\n[MAIL_LOG_ONLY] To: ${to}\nSubject: ${subject}\n${text}\n`);
    return;
  }
  await transporter.sendMail({
    from: `"${env.MAIL_FROM_NAME}" <${env.MAIL_FROM_EMAIL}>`,
    to,
    subject,
    html,
    text,
  });
};
