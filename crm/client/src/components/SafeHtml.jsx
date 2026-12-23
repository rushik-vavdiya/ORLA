/**
 * Renders untrusted email HTML in a fully sandboxed iframe: no scripts, no forms, no top navigation,
 * no same-origin access, and a CSP that blocks everything except inline styles and https/data images.
 */
export default function SafeHtml({ html, height = 260, title = "Email content" }) {
  const doc = `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src https: data:; style-src 'unsafe-inline'"><base target="_blank"><style>body{margin:0;padding:14px;font:14px/1.6 Inter,system-ui,sans-serif;color:#171614;background:#fff;word-wrap:break-word}img{max-width:100%;height:auto}a{color:#9A4E32}p{margin:0 0 10px}</style></head><body>${html ?? ""}</body></html>`;
  return <iframe title={title} sandbox="allow-popups" referrerPolicy="no-referrer" srcDoc={doc} style={{ height }} className="w-full rounded-lg border border-line bg-white" />;
}
