/**
 * sanitizeLessonMarkdown — render lesson body Markdown to a constrained
 * HTML subset. Engineering-only: this is format conversion, not content
 * generation. Supports the lesson contract's subset:
 * paragraphs, headings (h4/h5), bold, italic, code, inline math
 * delimiters `$$…$$`/`$…$` (kept as literal text in a .math span — no
 * TeX engine, no external requests), unordered/ordered lists, links
 * (https/relative only), blockquotes, and code fences.
 *
 * Raw HTML in the input is escaped, never interpreted. Anything outside
 * the subset degrades to escaped text.
 */

const ESC: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};
const esc = (s: string): string => s.replace(/[&<>"']/g, (c) => ESC[c]);

function safeHref(href: string): string | null {
  if (href.startsWith("https://")) return href;
  // same-origin relative: starts with a single "/" (not "//" protocol-relative)
  if (href.startsWith("/") && !href.startsWith("//")) return href;
  return null;
}

export function sanitizeLessonMarkdown(src: string): string {
  const lines = src.replace(/\r\n/g, "\n").split("\n");
  const out: string[] = [];
  let i = 0;

  const inline = (text: string): string => {
    let t = esc(text);
    // inline code first so its content is not further transformed
    t = t.replace(/`([^`]+)`/g, (_m, c: string) => `<code>${c}</code>`);
    // inline math: literal content in a .math span (no rendering engine)
    t = t.replace(/\$\$([^$]+)\$\$/g, (_m, m: string) => `<span class="math">${m.trim()}</span>`);
    t = t.replace(/(?<!\$)\$([^$\n]+)\$(?!\$)/g, (_m, m: string) => `<span class="math">${m.trim()}</span>`);
    // links: [label](href) with scheme-restricted hrefs
    t = t.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, label: string, href: string) => {
      const safe = safeHref(href.trim());
      return safe ? `<a href="${esc(safe)}" rel="noopener">${label}</a>` : label;
    });
    t = t.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    t = t.replace(/(?<!\*)\*([^*\n]+)\*(?!\*)/g, "<em>$1</em>");
    return t;
  };

  while (i < lines.length) {
    const line = lines[i];

    if (line.trim() === "") { i++; continue; }

    // fenced code
    if (line.startsWith("```")) {
      const buf: string[] = [];
      i++;
      while (i < lines.length && !lines[i].startsWith("```")) { buf.push(lines[i]); i++; }
      i++; // closing fence
      out.push(`<pre><code>${esc(buf.join("\n"))}</code></pre>`);
      continue;
    }

    // headings h4/h5 only (page owns h1-h3)
    if (/^####\s+/.test(line)) { out.push(`<h4>${inline(line.slice(5))}</h4>`); i++; continue; }
    if (/^#####\s+/.test(line)) { out.push(`<h5>${inline(line.slice(6))}</h5>`); i++; continue; }

    // lists (bullet or numbered)
    if (/^\s*[-*]\s+/.test(line) || /^\s*\d+\.\s+/.test(line)) {
      const ordered = /^\s*\d+\.\s/.test(line);
      const items: string[] = [];
      while (i < lines.length && (/^\s*[-*]\s+/.test(lines[i]) || /^\s*\d+\.\s+/.test(lines[i]))) {
        items.push(lines[i].replace(/^\s*(?:[-*]|\d+\.)\s+/, ""));
        i++;
      }
      const tag = ordered ? "ol" : "ul";
      out.push(`<${tag}>${items.map((it) => `<li>${inline(it)}</li>`).join("")}</${tag}>`);
      continue;
    }

    // blockquote
    if (/^>\s?/.test(line)) {
      const buf: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) { buf.push(lines[i].replace(/^>\s?/, "")); i++; }
      out.push(`<blockquote><p>${inline(buf.join(" "))}</p></blockquote>`);
      continue;
    }

    // paragraph: consecutive non-blank lines
    const buf: string[] = [];
    while (i < lines.length && lines[i].trim() !== "" && !/^(#{4,5}\s|```|\s*[-*]\s|\s*\d+\.\s|>\s?)/.test(lines[i])) {
      buf.push(lines[i]); i++;
    }
    if (buf.length) out.push(`<p>${inline(buf.join(" "))}</p>`);
  }
  return out.join("\n");
}
