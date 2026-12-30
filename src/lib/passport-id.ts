// Resolve only local passport identifiers. A scanned URL is never used as a navigation target.
export function passportId(raw: string) {
  const value = raw.trim();
  const path = value.match(/^(?:https?:\/\/[^/?#\s]+)?\/p\/([a-z0-9-]+)\/?(?:[?#].*)?$/i);
  const id = path ? path[1] : value;
  return /^[a-z0-9][a-z0-9-]{0,79}$/i.test(id) ? id.toUpperCase() : null;
}
