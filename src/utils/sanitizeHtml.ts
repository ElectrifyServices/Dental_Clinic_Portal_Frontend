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
