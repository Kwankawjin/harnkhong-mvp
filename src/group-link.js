// Turns a pasted invite link (alone or inside a chat message) into an in-app path.
// Only the group id and invite token are kept, so a link can never lead to another site.
// Group ids are UUIDs; requiring one keeps product searches and other sites' /groups/ links as searches.

const GROUP_LINK = /(?:^|[\s/])groups\/([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})(?![0-9a-z-])([^\s<>"']*)/i;

export function parseGroupLink(text) {
  const match = String(text || "").match(GROUP_LINK);
  if (!match) return null;
  const invite = new URLSearchParams(match[2].split("#")[0].split("?")[1] || "").get("invite");
  return `/groups/${match[1].toLowerCase()}${invite ? `?invite=${encodeURIComponent(invite)}` : ""}`;
}
