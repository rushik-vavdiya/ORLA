/** One-click automation templates. They install switched off so nothing sends until you review them. */
const p = (s) => `<p style="font:16px/1.5 system-ui,sans-serif">${s}</p>`;

export const PRESETS = {
  welcome_series: {
    name: "Welcome series", description: "Greet new contacts, then follow up after 3 days.",
    trigger: { type: "contact_created", config: {} },
    steps: [
      { id: "welcome", kind: "action", type: "send_email", subject: "Welcome, {{firstName|friend}}", bodyHtml: p("Hi {{firstName|there}}, thanks for joining {{tenantName}}. Reply to this email any time."), marketing: true },
      { id: "wait3d", kind: "delay", type: "delay", minutes: 3 * 24 * 60 },
      { id: "follow", kind: "action", type: "send_email", subject: "Anything we can help with?", bodyHtml: p("Hi {{firstName|there}}, just checking in. What are you looking for?"), marketing: true },
    ],
  },
  win_back: {
    name: "Win-back: quiet for 90 days", description: "Re-engage customers who went quiet, then create a task if they stay silent.",
    trigger: { type: "no_activity", config: { days: 90 } }, reentryDays: 180,
    conditions: { op: "and", rules: [{ field: "lifecycleStage", operator: "is", value: "customer" }] },
    steps: [
      { id: "tag", kind: "action", type: "add_tag", tag: "win-back" },
      { id: "email", kind: "action", type: "send_email", subject: "We miss you, {{firstName|friend}}", bodyHtml: p("Hi {{firstName|there}}, it has been a while. Here is what is new since your last visit."), marketing: true },
      { id: "wait7d", kind: "delay", type: "delay", minutes: 7 * 24 * 60 },
      { id: "quiet", kind: "condition", type: "condition", rules: { op: "and", rules: [{ field: "lastActivityAt", operator: "not_within_last_days", value: 7 }] } },
      { id: "task", kind: "action", type: "create_task", title: "Call {{firstName}}: win-back, no reply", dueInDays: 1, assignee: "owner" },
    ],
  },
  abandoned_cart: {
    name: "Abandoned cart recovery", description: "One hour after a cart is abandoned, remind the shopper.",
    trigger: { type: "cart_abandoned", config: {} }, reentryDays: 3,
    steps: [
      { id: "wait1h", kind: "delay", type: "delay", minutes: 60 },
      { id: "email", kind: "action", type: "send_email", subject: "You left something behind", bodyHtml: p("Hi {{firstName|there}}, your cart is waiting for you."), marketing: true },
    ],
  },
  hot_lead_followup: {
    name: "Hot lead follow-up", description: "When a contact is tagged 'hot', assign an owner and create a call task.",
    trigger: { type: "tag_added", config: { tag: "hot" } },
    steps: [
      { id: "owner", kind: "action", type: "assign_owner", owner: "round_robin" },
      { id: "task", kind: "action", type: "create_task", title: "Call hot lead {{firstName}}", dueInDays: 0, assignee: "owner" },
      { id: "ping", kind: "action", type: "notify", message: "New hot lead: {{fullName|a new contact}}", to: "owner" },
    ],
  },
  deal_won_thanks: {
    name: "Deal won: thank you", description: "Thank the customer and schedule a check-in a month later.",
    trigger: { type: "deal_stage_changed", config: { toStage: "Won" } },
    steps: [
      { id: "mail", kind: "action", type: "send_email", subject: "Thank you, {{firstName|friend}}", bodyHtml: p("Hi {{firstName|there}}, we are glad to work with you."), marketing: false },
      { id: "task", kind: "action", type: "create_task", title: "Check in with {{firstName}}", dueInDays: 30, assignee: "owner" },
    ],
  },
  // ---- order emails (transactional: sent even to people who have not agreed to marketing) ----
  order_confirmation: {
    name: "Order confirmation", description: "Right after an order, confirm it with the order number and total.",
    trigger: { type: "order_placed", config: {} },
    steps: [{ id: "mail", kind: "action", type: "send_email", subject: "We have your order #{{trigger.externalId}}", bodyHtml: p("Hi {{firstName|there}}, thank you for your order #{{trigger.externalId}} of {{trigger.total}} {{trigger.currency}}. We will email you again when it ships."), marketing: false }],
  },
  order_shipped: {
    name: "Order shipped", description: "Tell the customer the moment an order is marked shipped.",
    trigger: { type: "order_status", config: { status: "shipped" } },
    steps: [{ id: "mail", kind: "action", type: "send_email", subject: "Your order #{{trigger.externalId}} is on its way", bodyHtml: p("Hi {{firstName|there}}, good news: your order has shipped and is on its way to you."), marketing: false }],
  },
  order_delivered_review: {
    name: "Delivered: ask for feedback", description: "Three days after delivery, ask how it went.",
    trigger: { type: "order_status", config: { status: "delivered" } },
    steps: [
      { id: "wait3d", kind: "delay", type: "delay", minutes: 3 * 24 * 60 },
      { id: "mail", kind: "action", type: "send_email", subject: "How was your order, {{firstName|friend}}?", bodyHtml: p("Hi {{firstName|there}}, we hope you love it. Reply to this email and tell us how it went: we read every answer."), marketing: false },
    ],
  },
  order_refunded: {
    name: "Refund issued", description: "Reassure the customer when a refund is processed.",
    trigger: { type: "order_status", config: { status: "refunded" } },
    steps: [{ id: "mail", kind: "action", type: "send_email", subject: "Your refund is on its way", bodyHtml: p("Hi {{firstName|there}}, we have processed your refund. It can take 5 to 7 working days to reach your account."), marketing: false }],
  },
  first_order_thanks: {
    name: "First order: welcome to the family", description: "A personal thank-you after someone's very first order, and a tag so you can find them.",
    trigger: { type: "order_placed", config: {} }, conditions: { op: "and", rules: [{ field: "orderCount", operator: "eq", value: 1 }] },
    steps: [
      { id: "tag", kind: "action", type: "add_tag", tag: "first-time-buyer" },
      { id: "mail", kind: "action", type: "send_email", subject: "Thank you for your first order, {{firstName|friend}}", bodyHtml: p("Hi {{firstName|there}}, it means a lot that you chose us. If anything about your order is not right, just reply here."), marketing: false },
    ],
  },
  vip_big_order: {
    name: "Big order: treat as VIP", description: "Orders over 20,000 tag the customer VIP, alert you and create a thank-you call.",
    trigger: { type: "order_placed", config: { minTotal: 20000 } },
    steps: [
      { id: "tag", kind: "action", type: "add_tag", tag: "vip" },
      { id: "ping", kind: "action", type: "notify", message: "Big order from {{fullName|a customer}}", to: "owner" },
      { id: "task", kind: "action", type: "create_task", title: "Thank {{firstName}} personally for the big order", dueInDays: 1, assignee: "owner" },
    ],
  },
  cross_sell: {
    name: "Two weeks after delivery: come back", description: "Two weeks after an order is delivered, invite the customer to browse again.",
    trigger: { type: "order_status", config: { status: "delivered" } },
    steps: [
      { id: "wait14d", kind: "delay", type: "delay", minutes: 14 * 24 * 60 },
      { id: "mail", kind: "action", type: "send_email", subject: "Something new for you, {{firstName|friend}}", bodyHtml: p("Hi {{firstName|there}}, since your last order we have added new pieces we think you will like."), marketing: true },
    ],
  },
  // ---- leads and newsletter ----
  newsletter_welcome: {
    name: "Newsletter welcome", description: "When someone is tagged 'newsletter', send a friendly welcome.",
    trigger: { type: "tag_added", config: { tag: "newsletter" } },
    steps: [{ id: "mail", kind: "action", type: "send_email", subject: "You are in, {{firstName|friend}}", bodyHtml: p("Hi {{firstName|there}}, thanks for subscribing. Expect new collections, offers and the occasional story from our workshop."), marketing: true }],
  },
  lead_nurture: {
    name: "New lead: three-email nurture", description: "Introduce yourself, follow up after 2 days, and make a last offer after 5 more.",
    trigger: { type: "contact_created", config: {} }, conditions: { op: "and", rules: [{ field: "lifecycleStage", operator: "in", value: ["lead", "mql", "sql"] }] },
    steps: [
      { id: "m1", kind: "action", type: "send_email", subject: "Nice to meet you, {{firstName|friend}}", bodyHtml: p("Hi {{firstName|there}}, I am glad you found us. Tell me what you are looking for and I will help you find it."), marketing: true },
      { id: "w1", kind: "delay", type: "delay", minutes: 2 * 24 * 60 },
      { id: "m2", kind: "action", type: "send_email", subject: "A few of our favourites", bodyHtml: p("Hi {{firstName|there}}, here are the pieces customers come back for most. Reply if you would like a recommendation."), marketing: true },
      { id: "w2", kind: "delay", type: "delay", minutes: 5 * 24 * 60 },
      { id: "m3", kind: "action", type: "send_email", subject: "Still thinking it over?", bodyHtml: p("Hi {{firstName|there}}, if you have any questions at all, just reply. We are happy to help."), marketing: true },
    ],
  },
  cart_recovery_two_step: {
    name: "Abandoned cart: two reminders", description: "A gentle reminder after 1 hour and a last one after a day.",
    trigger: { type: "cart_abandoned", config: {} }, reentryDays: 3,
    steps: [
      { id: "w1", kind: "delay", type: "delay", minutes: 60 },
      { id: "m1", kind: "action", type: "send_email", subject: "You left something behind, {{firstName|friend}}", bodyHtml: p("Hi {{firstName|there}}, the items in your cart are still waiting for you."), marketing: true },
      { id: "w2", kind: "delay", type: "delay", minutes: 24 * 60 },
      { id: "m2", kind: "action", type: "send_email", subject: "Last call for your cart", bodyHtml: p("Hi {{firstName|there}}, we are holding your cart for one more day. Reply if you need any help checking out."), marketing: true },
    ],
  },
  reengage_30d: {
    name: "Quiet for 30 days: check in", description: "A short friendly note to anyone who has not been in touch for a month.",
    trigger: { type: "no_activity", config: { days: 30 } }, reentryDays: 90,
    steps: [{ id: "mail", kind: "action", type: "send_email", subject: "Just checking in, {{firstName|friend}}", bodyHtml: p("Hi {{firstName|there}}, it has been a little while. Is there anything we can help you with?"), marketing: true }],
  },
  // ---- support ----
  ticket_received: {
    name: "Support: we got your message", description: "Instantly confirm a new ticket so the customer knows it arrived.",
    trigger: { type: "ticket_created", config: {} },
    steps: [{ id: "mail", kind: "action", type: "send_email", subject: "We received your request (#{{trigger.number}})", bodyHtml: p("Hi {{firstName|there}}, thank you for writing in. Your request number is #{{trigger.number}}. We will reply as soon as we can."), marketing: false }],
  },
};
