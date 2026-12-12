import DOMPurify from "dompurify";

/**
 * Sanitises HTML that contains user / patient entered text before it is put in
 * the DOM (audit finding 8). Inline styles and <style> blocks are kept so that
 * generated PDFs look the same; scripts and event handlers are removed.
 */
export function sanitizeHtml(html: string): string {
  return DOMPurify.sanitize(html, {
    ADD_TAGS: ["style"],
    ADD_ATTR: ["style", "class", "crossorigin"],
    ALLOWED_URI_REGEXP: /^(?:(?:https?|data|blob|mailto|tel):|[^a-z]|[a-z+.-]+(?:[^a-z+.\-:]|$))/i,
  });
}

/**
 * Same as sanitizeHtml, for a complete HTML document that is written into a print /
 * preview window with document.write(). Scripts and inline event handlers are removed;
 * head content (title, meta, style, link) and the DOCTYPE are kept so the print layout
 * does not change.
 */
export function sanitizeDocumentHtml(html: string): string {
  const out = DOMPurify.sanitize(html, {
    WHOLE_DOCUMENT: true,
    ADD_TAGS: ["style", "title", "meta", "link", "head", "html", "body"],
    ADD_ATTR: ["style", "class", "crossorigin", "charset", "name", "content", "rel", "href", "lang", "media"],
    ALLOWED_URI_REGEXP: /^(?:(?:https?|data|blob|mailto|tel):|[^a-z]|[a-z+.-]+(?:[^a-z+.\-:]|$))/i,
  });
  return /^\s*<!doctype/i.test(html) ? "<!DOCTYPE html>" + out : out;
}

/** Writes a sanitised HTML document into a print / preview window. */
export function writeSafe(win: Window, html: string): void {
  win.document.write(sanitizeDocumentHtml(html));
}
