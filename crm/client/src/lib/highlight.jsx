/** Tiny dependency-free syntax highlighter for the docs: JS, Python, PHP, shell, .env and HTML. */
const COLORS = {
  comment: "#6e7681", string: "#a5d6a7", keyword: "#ff7b9c", number: "#ffb86c", fn: "#7dcfff",
  prop: "#e5c07b", variable: "#c4a7e7", tag: "#ff7b9c", attr: "#e5c07b", flag: "#ffb86c", cmd: "#7dcfff", key: "#e5c07b",
};

const JS_KW = "const|let|var|function|async|await|return|if|else|try|catch|finally|import|from|export|default|new|null|undefined|true|false|throw|for|of|in|class|typeof";
const PY_KW = "def|import|from|return|if|elif|else|try|except|finally|for|in|as|not|and|or|with|raise|class|pass|lambda|None|True|False|await|async";
const PHP_KW = "function|fn|return|if|else|elseif|foreach|for|as|require_once|require|include|new|null|true|false|array|throw|try|catch|echo|static|public|private|class";

const STR_JS = String.raw`\`(?:\\.|[^\`\\])*\`|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'`;
const STR_PY = String.raw`[fbr]?"""[\s\S]*?"""|[fbr]?"(?:\\.|[^"\\\n])*"|[fbr]?'(?:\\.|[^'\\\n])*'`;

const RULES = {
  js: [["comment", String.raw`\/\/[^\n]*|\/\*[\s\S]*?\*\/`], ["string", STR_JS], ["keyword", `\\b(?:${JS_KW})\\b`], ["number", String.raw`\b\d+(?:\.\d+)?\b`], ["fn", String.raw`\b[A-Za-z_$][\w$]*(?=\()`], ["prop", String.raw`\b[A-Za-z_$][\w$]*(?=\s*:)`]],
  py: [["comment", String.raw`#[^\n]*`], ["string", STR_PY], ["keyword", `\\b(?:${PY_KW})\\b`], ["number", String.raw`\b\d+(?:\.\d+)?\b`], ["fn", String.raw`\b[A-Za-z_]\w*(?=\()`], ["prop", String.raw`\b[A-Za-z_]\w*(?==)`]],
  php: [["comment", String.raw`\/\/[^\n]*|#[^\n]*|\/\*[\s\S]*?\*\/`], ["string", String.raw`"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'`], ["variable", String.raw`\$[A-Za-z_]\w*`], ["keyword", `\\b(?:${PHP_KW})\\b`], ["number", String.raw`\b\d+(?:\.\d+)?\b`], ["fn", String.raw`\b[A-Za-z_]\w*(?=\()`]],
  bash: [["comment", String.raw`#[^\n]*`], ["string", String.raw`"(?:\\.|[^"\\])*"|'[^']*'`], ["variable", String.raw`\$[A-Za-z_]\w*`], ["flag", String.raw`(?<=\s)--?[A-Za-z][\w-]*`], ["cmd", String.raw`^curl\b|^npm\b|^node\b`]],
  env: [["comment", String.raw`#[^\n]*`], ["key", String.raw`^[A-Z][A-Z0-9_]*(?==)`], ["string", String.raw`orla_(?:live|pub)_\S+|https?:\/\/\S+`]],
  html: [["comment", String.raw`<!--[\s\S]*?-->|\/\/[^\n]*`], ["string", STR_JS], ["tag", String.raw`<\/?[A-Za-z][\w-]*|\/?>`], ["keyword", `\\b(?:${JS_KW})\\b`], ["number", String.raw`\b\d+(?:\.\d+)?\b`], ["fn", String.raw`\b[A-Za-z_$][\w$]*(?=\()`], ["prop", String.raw`\b[A-Za-z_$][\w$]*(?=\s*:)`]],
};

const compiled = {};
function compile(lang) {
  const rules = RULES[lang];
  if (!rules) return null;
  return (compiled[lang] ??= { names: rules.map((r) => r[0]), re: new RegExp(rules.map((r) => `(${r[1]})`).join("|"), "gm") });
}

export function highlight(text, lang) {
  const c = compile(lang);
  if (!c) return text;
  const out = [];
  let last = 0, m;
  c.re.lastIndex = 0;
  while ((m = c.re.exec(text))) {
    if (m[0] === "") { c.re.lastIndex++; continue; }
    if (m.index > last) out.push(text.slice(last, m.index));
    const type = c.names[m.slice(1).findIndex((g) => g !== undefined)];
    out.push(<span key={m.index} style={{ color: COLORS[type], ...(type === "comment" && { fontStyle: "italic" }) }}>{m[0]}</span>);
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}
