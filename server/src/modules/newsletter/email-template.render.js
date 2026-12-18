// Turns a saved template into the email itself. Email programs ignore most
// CSS, so the layout uses tables and styles written on each element.

const escapeHtml = value =>
  String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')

// Asks Cloudinary for a smaller copy. WEBP and AVIF become
// JPG, which Outlook can show.
export const emailImageUrl = url =>
  url
    .replace('/image/upload/', '/image/upload/c_limit,w_1200,q_auto/')
    .replace(/\.(webp|avif)$/i, '.jpg')

const imageTag = (image, width) =>
  `<img src="${escapeHtml(emailImageUrl(image.url))}" alt="${escapeHtml(image.alt)}" width="${width}" ` +
  `style="display:block;width:100%;max-width:${width}px;height:auto;border:0;">`

// A blank line starts a new paragraph, a single line break stays a line break
const paragraphs = text =>
  String(text || '')
    .split(/\n\s*\n/)
    .filter(part => part.trim())
    .map(part => `<p style="margin:0 0 16px;font-size:15px;line-height:1.7;color:#4a4640;">${escapeHtml(part.trim()).replaceAll('\n', '<br>')}</p>`)
    .join('')

// The pictures after the first one sit two to a row
const gallery = images => {
  const rows = []

  for (let index = 0; index < images.length; index += 2) {
    const pair = images.slice(index, index + 2)
    const cells = pair
      .map(image => `<td width="50%" valign="top" style="padding:4px;">${imageTag(image, 260)}</td>`)
      .join('')

    rows.push(`<tr>${cells}${pair.length === 1 ? '<td width="50%"></td>' : ''}</tr>`)
  }

  return rows.length
    ? `<tr><td style="padding:0 28px 24px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows.join('')}</table></td></tr>`
    : ''
}

const button = (text, url) =>
  `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px 0 12px;"><tr>` +
  `<td bgcolor="#171614" style="background:#171614;mso-padding-alt:14px 28px;">` +
  `<a href="${escapeHtml(url)}" style="display:inline-block;padding:14px 28px;color:#ffffff;font-size:13px;font-weight:bold;letter-spacing:1px;text-decoration:none;">${escapeHtml(text)}</a>` +
  `</td></tr></table>`

/** Large one-time code block (password reset, etc.) */
const codeBlock = code =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 24px;">` +
  `<tr><td align="center" bgcolor="#f6f3ee" style="background:#f6f3ee;padding:22px 16px;border:1px solid #e5e0d8;">` +
  `<p style="margin:0 0 8px;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#8a857d;">Your code</p>` +
  `<p style="margin:0;font-size:32px;line-height:1.2;letter-spacing:8px;font-weight:bold;color:#171614;">${escapeHtml(code)}</p>` +
  `</td></tr></table>`

const DEFAULT_FOOTER =
  'You are receiving this because you signed up for the ORLA newsletter.'

export const renderEmail = ({
  subject,
  heading,
  message,
  images = [],
  buttonText,
  buttonUrl,
  code,
  footer = DEFAULT_FOOTER
}) => {
  const [cover, ...rest] = images
  // Inboxes show this next to the subject
  const preview = [code ? `Your code is ${code}.` : '', String(message || '')]
    .filter(Boolean)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 110)

  const html = `<!DOCTYPE html>
<html lang="en" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="color-scheme" content="light">
<title>${escapeHtml(subject)}</title>
<!--[if mso]><noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript><![endif]-->
<style>
@media only screen and (max-width:480px) {
  .pad { padding-left:20px !important; padding-right:20px !important; }
  .title { font-size:22px !important; }
}
</style>
</head>
<body style="margin:0;padding:0;background:#f6f3ee;font-family:Arial,Helvetica,sans-serif;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">${escapeHtml(preview)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#f6f3ee" style="background:#f6f3ee;">
<tr><td align="center" style="padding:24px 12px;">
<!--[if mso]><table role="presentation" width="600" cellpadding="0" cellspacing="0" align="center"><tr><td><![endif]-->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#ffffff" style="max-width:600px;background:#ffffff;">
<tr><td class="pad" bgcolor="#171614" style="padding:22px 28px;background:#171614;color:#f6f3ee;font-size:22px;font-weight:bold;letter-spacing:6px;">ORLA</td></tr>
${cover ? `<tr><td>${imageTag(cover, 600)}</td></tr>` : ''}
<tr><td class="pad" style="padding:28px 28px 12px;">
${heading ? `<h1 class="title" style="margin:0 0 16px;font-size:26px;line-height:1.25;color:#171614;">${escapeHtml(heading)}</h1>` : ''}
${paragraphs(message)}
${code ? codeBlock(code) : ''}
${buttonText && buttonUrl ? button(buttonText, buttonUrl) : ''}
</td></tr>
${gallery(rest)}
<tr><td class="pad" style="padding:20px 28px;border-top:1px solid #e5e0d8;font-size:12px;line-height:1.6;color:#8a857d;">${escapeHtml(footer)}</td></tr>
</table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr>
</table>
</body>
</html>`

  // For email programs that show plain text only
  const text = [
    heading,
    message,
    code ? `Your code: ${code}` : '',
    buttonText && buttonUrl ? `${buttonText}: ${buttonUrl}` : ''
  ]
    .filter(Boolean)
    .join('\n\n')

  return { html, text }
}
