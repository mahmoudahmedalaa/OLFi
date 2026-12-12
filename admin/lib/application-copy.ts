/** Keep raw audit records intact while removing historical test narration from presentation. */
export function applicationEventBody(body: string | null): string | null {
  if (!body) return null;
  if (/synthetic demo case for Ahmed|figures reconciled to the current/i.test(body)) return null;
  return body;
}
