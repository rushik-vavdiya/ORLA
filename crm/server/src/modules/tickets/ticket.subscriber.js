import { bus } from "../../utils/bus.js";
import { runWithTenant } from "../../utils/tenantContext.js";
import { EmailMessage } from "../emails/email.models.js";
import { Ticket } from "./ticket.models.js";
import { customerMessage } from "./ticket.service.js";
import { logger } from "../../config/logger.js";

let attached = false;
/** An inbound email whose subject contains "[#123]" is a customer reply to ticket 123. */
export function attachTicketSubscriber() {
  if (attached) return;
  attached = true;
  bus.on("email.received", (p) => {
    runWithTenant(p.tenantId, async () => {
      const msg = await EmailMessage.findById(p.messageId).lean();
      const num = msg?.subject?.match(/\[#(\d{1,9})\]/)?.[1];
      if (!num) return;
      const t = await Ticket.findOne({ number: Number(num), contactId: msg.contactId }).lean();
      if (t) await customerMessage(t._id, msg.bodyText ?? "", "Customer (email)", { actor: { id: "email", name: "Inbound email", kind: "system" } });
    }).catch((err) => logger.error({ err: err.message }, "ticket email link failed"));
  });
}
