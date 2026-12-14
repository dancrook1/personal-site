import { createCn } from "cn/config";

// Teach the merger the custom type sizes in globals.css. Without this it reads
// `text-label` as a colour and drops it when a `text-*` colour follows.
export const cn = createCn({
  extend: { classGroups: { "font-size": [{ text: ["tiny", "caption", "label", "body", "title", "display"] }] } },
});
