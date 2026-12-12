import { createCn } from "cn/config";

/**
 * Class merging aware of our design tokens (globals.css @theme). Without this,
 * `text-subhead` (a size) and `text-muted` (a colour) look like the same group
 * and one of them gets dropped.
 */
export const cn = createCn({
  extend: {
    classGroups: {
      "font-size": [{ text: ["large-title", "title1", "title2", "title3", "body", "callout", "subhead", "footnote", "caption"] }],
      "text-color": [{ text: ["bg", "card", "raised", "line", "fg", "muted", "dim", "ok", "bad"] }],
      rounded: [{ rounded: ["card", "inner", "button"] }],
    },
  },
});
