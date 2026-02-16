/**
 * Sanitize user or API-sourced HTML/text to prevent XSS.
 * Use for any content rendered in the DOM (e.g. scene_overview, descriptions).
 */
import DOMPurify from 'dompurify';

/**
 * Sanitize a string for safe display as HTML.
 * Strips scripts and dangerous attributes; keeps safe tags if any.
 */
export function sanitizeHtml(html: string): string {
  if (typeof html !== 'string') return '';
  return DOMPurify.sanitize(html, { ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'p', 'br'] });
}

/**
 * Sanitize for plain-text display (no HTML). Escapes and returns safe text.
 */
export function sanitizeText(text: string): string {
  if (typeof text !== 'string') return '';
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}
