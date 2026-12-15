import { describe, expect, it } from "vitest";
import { sanitizeLessonMarkdown } from "../../../apps/web/src/lib/markdown.js";

/**
 * Lesson body sanitization: the renderer must never let lesson content
 * become raw HTML, and must keep the constrained element set. Content
 * samples below are neutral engineering strings (no scientific claims).
 */
describe("lesson markdown sanitization", () => {
  it("escapes raw HTML instead of interpreting it", () => {
    const out = sanitizeLessonMarkdown(`Hello <script>alert(1)</script> <img src=x onerror=alert(2)>`);
    expect(out).not.toContain("<script>");
    expect(out).not.toContain("<img");
    expect(out).toContain("&lt;script&gt;");
    expect(out).toContain("<p>");
  });

  it("renders paragraphs and the heading subset (h4/h5 only)", () => {
    const out = sanitizeLessonMarkdown(`#### A subheading\n##### Deeper\n\nSome text.`);
    expect(out).toContain("<h4>A subheading</h4>");
    expect(out).toContain("<h5>Deeper</h5>");
    expect(out).toContain("<p>Some text.</p>");
  });

  it("renders lists ordered and unordered", () => {
    const out = sanitizeLessonMarkdown(`- one\n- two\n\n1. first\n2. second`);
    expect(out).toContain("<ul><li>one</li><li>two</li></ul>");
    expect(out).toContain("<ol><li>first</li><li>second</li></ol>");
  });

  it("keeps math as literal .math spans (no TeX engine, no external calls)", () => {
    const out = sanitizeLessonMarkdown(`The value $$E = mc^2$$ and inline $a + b$ stays text.`);
    expect(out).toContain('<span class="math">E = mc^2</span>');
    expect(out).toContain('<span class="math">a + b</span>');
    expect(out).not.toContain("<svg");
  });

  it("allows only https and same-origin-relative link hrefs", () => {
    const ok = sanitizeLessonMarkdown(`[label](https://example.com/x) and [rel](/academy/)`);
    expect(ok).toContain('<a href="https://example.com/x" rel="noopener">label</a>');
    expect(ok).toContain('<a href="/academy/" rel="noopener">rel</a>');
    const bad = sanitizeLessonMarkdown(`[x](javascript:alert(1)) [y](http://insecure) [z](data:text/html,x)`);
    expect(bad).not.toContain("javascript:");
    expect(bad).not.toContain("http://insecure");
    expect(bad).not.toContain("data:");
    expect(bad).toContain("x"); // label survives as text
  });

  it("fences code as escaped pre blocks", () => {
    const out = sanitizeLessonMarkdown("```\n<b>not html</b> & more\n```");
    expect(out).toContain("<pre><code>&lt;b&gt;not html&lt;/b&gt; &amp; more</code></pre>");
  });

  it("applies bold and italic after code escaping", () => {
    const out = sanitizeLessonMarkdown(`**bold** and *italic* and ` + "`code`");
    expect(out).toContain("<strong>bold</strong>");
    expect(out).toContain("<em>italic</em>");
    expect(out).toContain("<code>code</code>");
  });
});
