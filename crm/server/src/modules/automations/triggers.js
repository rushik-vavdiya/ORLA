/** trigger type -> the bus event that starts it, and a matcher for its config. */
export const TRIGGERS = {
  contact_created: { event: "contact.created", label: "Contact created", match: () => true },
  tag_added: { event: "contact.tag_added", label: "Tag added", match: (cfg, p) => !cfg.tag || cfg.tag === p.tag },
  order_placed: { event: "order.placed", label: "Order placed", match: (cfg, p) => !cfg.minTotal || (p.total ?? 0) >= cfg.minTotal },
  cart_abandoned: { event: "cart.abandoned", label: "Cart abandoned", match: () => true },
  deal_stage_changed: { event: "deal.stage_changed", label: "Deal stage changed", match: (cfg, p) => (!cfg.toStage || cfg.toStage === p.to) && (!cfg.fromStage || cfg.fromStage === p.from) },
  order_status: { event: "order.updated", label: "Order status changes", match: (cfg, p) => (!cfg.status || cfg.status === p.status) && p.previousStatus !== p.status },
  ticket_created: { event: "ticket.created", label: "Support ticket created", match: () => true },
  inbound_event: { event: "event.received", label: "Inbound event", match: (cfg, p) => !!cfg.eventType && cfg.eventType === p.type },
  no_activity: { event: null, label: "No activity for N days", match: () => true }, // fired by the scheduler
};
export const typesForEvent = (event) => Object.entries(TRIGGERS).filter(([, t]) => t.event === event).map(([k]) => k);
export const TRIGGER_EVENTS = [...new Set(Object.values(TRIGGERS).map((t) => t.event).filter(Boolean))];
