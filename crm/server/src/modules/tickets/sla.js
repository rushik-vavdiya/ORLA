/** SLA targets in minutes by priority: [first response, resolution]. Time runs 24/7 (no business hours yet). */
export const SLA_MINUTES = { urgent: [60, 4 * 60], high: [4 * 60, 24 * 60], normal: [8 * 60, 3 * 24 * 60], low: [24 * 60, 7 * 24 * 60] };

export function dueDates(priority, from = new Date()) {
  const [first, resolve] = SLA_MINUTES[priority];
  return { firstResponseDueAt: new Date(from.getTime() + first * 60_000), resolutionDueAt: new Date(from.getTime() + resolve * 60_000) };
}

/** met | ok | due_soon (last 25% of the window) | breached | paused */
export function timerState({ dueAt, doneAt, startAt, paused = false, now = new Date() }) {
  if (!dueAt) return null;
  if (doneAt) return { state: doneAt <= dueAt ? "met" : "breached", dueAt };
  if (paused) return { state: "paused", dueAt };
  if (now > dueAt) return { state: "breached", dueAt, overdueMinutes: Math.round((now - dueAt) / 60_000) };
  const total = dueAt - startAt;
  return { state: dueAt - now <= total * 0.25 ? "due_soon" : "ok", dueAt, remainingMinutes: Math.round((dueAt - now) / 60_000) };
}

export function slaOf(t, now = new Date()) {
  const closed = ["solved", "closed"].includes(t.status);
  return {
    firstResponse: timerState({ dueAt: t.firstResponseDueAt, doneAt: t.firstRespondedAt, startAt: t.createdAt, now }),
    resolution: timerState({ dueAt: t.resolutionDueAt, doneAt: closed ? t.resolvedAt ?? now : null, startAt: t.createdAt, paused: ["pending", "on_hold"].includes(t.status), now }),
  };
}
