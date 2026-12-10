import { createHash } from "node:crypto";

export function normalizeText(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function fingerprint(
  company: string,
  title: string,
  location: string | null,
): string {
  const raw = [company, title, location ?? ""].map(normalizeText).join("|");
  return createHash("sha256").update(raw).digest("hex");
}

const ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&apos;": "'",
  "&nbsp;": " ",
  "&ndash;": "-",
  "&mdash;": "-",
  "&rsquo;": "'",
  "&lsquo;": "'",
  "&ldquo;": '"',
  "&rdquo;": '"',
  "&hellip;": "...",
};

export function stripHtml(html: string | null | undefined): string | null {
  if (!html) return null;
  let text = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<\/(p|div|li|h[1-6]|tr)>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, " ");
  for (const [entity, char] of Object.entries(ENTITIES)) {
    text = text.split(entity).join(char);
  }
  text = text
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n\s*\n+/g, "\n\n")
    .trim();
  return text || null;
}

export function detectWorkMode(
  text: string | null | undefined,
): "remote" | "hybrid" | "onsite" | "unknown" {
  const t = normalizeText(text ?? "");
  if (/\b(remote|remoto|teletrabajo|anywhere|distributed)\b/.test(t)) {
    return "remote";
  }
  if (/\b(hybrid|hibrido)\b/.test(t)) return "hybrid";
  if (/\b(onsite|on site|presencial|in office)\b/.test(t)) return "onsite";
  return "unknown";
}