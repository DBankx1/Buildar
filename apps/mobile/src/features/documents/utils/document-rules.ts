// Who sees, replaces and approves each paper (PRODUCT D41). No Supabase here, so it runs under `node` in tests.
// Mirrors can_see_document() and review_document() in migration 11: change both.
import { SECTIONS, type SectionKey } from "../../setup/utils/setup.ts";

export type Section = SectionKey | "other";
export type Decision = "approved" | "rejected" | "changes";
export type Format = { kind: "pdf" | "image" | "other"; label: string };

export const SECTION_ORDER: Section[] = ["ownership", "survey", "drawings", "permits", "other"];
const PRIVATE: Section[] = ["ownership", "survey"];

/** The section a type belongs to; any name the setup doesn't know is "other" (document_section()). */
export function sectionOf(type: string): Section {
  return (Object.keys(SECTIONS) as SectionKey[]).find((k) => SECTIONS[k].slots.some((s) => s.type === type)) ?? "other";
}

/** Whether someone sees a paper: the owner's choice for them (`override`), else the section's default. */
export function sees(section: Section, role: string, seesAllPapers: boolean, override?: boolean): boolean {
  if (role === "owner" || (role === "contractor" && section === "drawings")) return true;
  if (override !== undefined) return override;
  return !PRIVATE.includes(section) && (role === "contractor" || seesAllPapers);
}

/** The owner can't take the drawings away from the contractor who approves them. */
export const fixedAccess = (section: Section, role: string) => role === "contractor" && section === "drawings";

/** Who may add a new version. The database refuses the contractor's ownership and survey papers. */
export const canReplace = (section: Section, role: string) =>
  role === "owner" || (role === "contractor" && !PRIVATE.includes(section));

/** Only drawings wait for the contractor's decision. */
export const needsReview = (section: Section) => section === "drawings";

/** The decision on the newest version: none yet means it waits for the contractor. */
export function reviewState(section: Section, newest: number, reviews: { version: number; decision: Decision }[]) {
  if (!needsReview(section)) return null;
  return reviews.find((r) => r.version === newest)?.decision ?? "waiting";
}

const IMAGE = ["jpg", "jpeg", "png", "heic", "webp"];
/** How a file opens, read from its name: PDFs page by page, photos zoomable, the rest in another app. */
export function formatOf(fileName: string): Format {
  const dot = fileName.lastIndexOf(".");
  const ext = dot > 0 ? fileName.slice(dot + 1).toLowerCase() : "";
  if (ext === "pdf") return { kind: "pdf", label: "PDF" };
  if (IMAGE.includes(ext)) return { kind: "image", label: ext === "jpeg" ? "JPG" : ext.toUpperCase() };
  return { kind: "other", label: ext.slice(0, 4).toUpperCase() || "FILE" };
}
