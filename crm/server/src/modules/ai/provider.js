import { env } from "../../config/env.js";
import { AppError } from "../../utils/errors.js";

/**
 * One function for every model vendor: complete({ system, user, json }) -> text.
 * Plain fetch against each vendor's REST API (no SDK dependency), 20 s timeout, 1 MB response cap.
 * AI_PROVIDER=none (default) or a missing key disables the whole AI layer; the UI hides it.
 */
const DEFAULTS = {
  openai: { base: "https://api.openai.com", model: "gpt-4.1-mini" },
  anthropic: { base: "https://api.anthropic.com", model: "claude-haiku-5-5" },
  gemini: { base: "https://generativelanguage.googleapis.com", model: "gemini-2.0-flash" },
};
export const PROVIDERS = Object.keys(DEFAULTS);

let override = null;
/** Tests inject a fake model here. */
export const __setProvider = (fn) => { override = fn; };

export const providerInfo = () => {
  if (override) return { provider: "test", available: true, model: "test" };
  const p = env.ai.provider;
  return { provider: PROVIDERS.includes(p) ? p : "none", available: PROVIDERS.includes(p) && !!env.ai.apiKey, model: env.ai.model || DEFAULTS[p]?.model };
};

const fail = (m, status = 502) => new AppError(status, "ai_failed", m);

async function post(url, headers, body) {
  let res;
  try { res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body), signal: AbortSignal.timeout(env.ai.timeoutMs), redirect: "error" }); }
  catch (e) { throw fail(e.name === "TimeoutError" ? "The AI provider timed out" : "The AI provider could not be reached", 504); }
  const text = await res.text();
  if (text.length > 1_000_000) throw fail("The AI provider sent too much data");
  if (!res.ok) throw fail(res.status === 401 || res.status === 403 ? "The AI provider rejected the API key" : res.status === 429 ? "The AI provider is rate limiting us, try again shortly" : `The AI provider failed (${res.status})`);
  try { return JSON.parse(text); } catch { throw fail("The AI provider sent an unreadable reply"); }
}

export async function complete({ system, user, json = false, maxTokens = 800 }) {
  if (override) return override({ system, user, json });
  const { provider, available, model } = providerInfo();
  if (!available) throw new AppError(501, "ai_unavailable", "AI is not configured on this server");
  const base = (env.ai.baseUrl || DEFAULTS[provider].base).replace(/\/+$/, "");
  const key = env.ai.apiKey;
  let out;
  if (provider === "openai") {
    const r = await post(`${base}/v1/chat/completions`, { Authorization: `Bearer ${key}` }, { model, max_tokens: maxTokens, temperature: 0.2, messages: [{ role: "system", content: system }, { role: "user", content: user }], ...(json && { response_format: { type: "json_object" } }) });
    out = r.choices?.[0]?.message?.content;
  } else if (provider === "anthropic") {
    const r = await post(`${base}/v1/messages`, { "x-api-key": key, "anthropic-version": "2023-06-01" }, { model, max_tokens: maxTokens, temperature: 0.2, system, messages: [{ role: "user", content: user }] });
    out = r.content?.filter((b) => b.type === "text").map((b) => b.text).join("");
  } else {
    const r = await post(`${base}/v1beta/models/${encodeURIComponent(model)}:generateContent`, { "x-goog-api-key": key }, { systemInstruction: { parts: [{ text: system }] }, contents: [{ role: "user", parts: [{ text: user }] }], generationConfig: { maxOutputTokens: maxTokens, temperature: 0.2, ...(json && { responseMimeType: "application/json" }) } });
    out = r.candidates?.[0]?.content?.parts?.map((p) => p.text).join("");
  }
  if (typeof out !== "string" || !out.trim()) throw fail("The AI provider returned an empty answer");
  return out;
}

/** Extracts a JSON object from a model reply, tolerating ```json fences and chatter around it. */
export function parseJson(text) {
  const t = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
  const s = t.indexOf("{"), e = t.lastIndexOf("}");
  if (s < 0 || e < s) throw fail("The AI answer was not valid JSON");
  try { return JSON.parse(t.slice(s, e + 1)); } catch { throw fail("The AI answer was not valid JSON"); }
}
