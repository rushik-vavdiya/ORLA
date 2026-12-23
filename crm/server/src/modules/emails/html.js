import sanitizeHtml from "sanitize-html";

const OPTS = {
  allowedTags: [...sanitizeHtml.defaults.allowedTags, "img", "h1", "h2", "span", "center", "table", "thead", "tbody", "tr", "td", "th", "hr", "u", "s"],
  allowedAttributes: { "*": ["style", "align", "width", "height", "bgcolor"], a: ["href", "title", "target", "rel"], img: ["src", "alt", "width", "height"], td: ["colspan", "rowspan", "style", "align", "valign"] },
  allowedSchemes: ["http", "https", "mailto", "tel"],
  allowedSchemesByTag: { img: ["http", "https", "data"] },
  allowedStyles: { "*": { color: [/^[#\w(),.\s%-]+$/], "background-color": [/^[#\w(),.\s%-]+$/], "text-align": [/^(left|right|center|justify)$/], "font-size": [/^[\d.]+(px|em|rem|%)$/], "font-weight": [/^[\w]+$/], padding: [/^[\d\spx%.-]+$/], margin: [/^[\d\spx%.-]+$/], "line-height": [/^[\d.]+(px|em|%)?$/] } },
  transformTags: { a: (tag, attribs) => ({ tagName: "a", attribs: { ...attribs, rel: "noopener noreferrer" } }) },
};

/** Removes scripts, event handlers, javascript: URLs and unknown tags from email HTML. */
export const cleanHtml = (html = "") => sanitizeHtml(html, OPTS);
/** Plain text version of HTML. */
export const toText = (html = "") => sanitizeHtml(html.replace(/<\/(p|div|h\d|li|tr)>|<br\s*\/?>/gi, "\n"), { allowedTags: [], allowedAttributes: {} }).replace(/\n{3,}/g, "\n\n").trim();

/**
 * Rewrites http(s) links to tracked redirect URLs. Returns the new html and the list of
 * original targets (the redirect endpoint only ever redirects to this stored list).
 */
export function trackLinks(html, baseUrl, token, skip = []) {
  const links = [];
  const out = html.replace(/href="(https?:\/\/[^"]+)"/gi, (m, url) => {
    const decoded = url.replace(/&amp;/g, "&");
    if (skip.some((s) => decoded.startsWith(s))) return m;
    links.push(decoded);
    return `href="${baseUrl}/e/c/${token}/${links.length - 1}"`;
  });
  return { html: out, links };
}
