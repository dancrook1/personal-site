/** Page sections in scroll order. The compass nav reads its bearings from this list. */
export const sections = [
  { id: "top", label: "Top" },
  { id: "now", label: "Now" },
  { id: "skills", label: "Skills" },
  { id: "done", label: "Done" },
  { id: "portfolio", label: "Portfolio" },
  { id: "contact", label: "Contact" },
] as const satisfies readonly { id: string; label: string }[];

export type SectionId = (typeof sections)[number]["id"];
