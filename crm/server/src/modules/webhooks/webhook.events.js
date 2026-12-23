/** Events a webhook can subscribe to. "*" subscribes to all of them. */
export const WEBHOOK_EVENTS = [
  "contact.created", "contact.updated", "contact.deleted", "contact.tag_added", "contact.unsubscribed", "contact.merged",
  "deal.created", "deal.updated", "deal.stage_changed", "deal.deleted", "deal.rotting",
  "event.received", "task.completed",
  "email.sent", "email.opened", "email.clicked", "email.received", "campaign.sent",
  "order.placed", "order.updated", "cart.abandoned", "cart.recovered", "ticket.created", "ticket.updated", "ticket.sla_breached",
  "automation.run_completed", "ping",
];
