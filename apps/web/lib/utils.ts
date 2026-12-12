import { createCn } from "cn/config";

export const cn = createCn({
  extend: {
    classGroups: {
      "font-size": [{ text: ["large-title", "title1", "title2", "title3", "body", "callout", "subhead", "footnote", "caption"] }],
      "text-color": [{ text: ["bg", "card", "raised", "line", "fg", "muted", "dim", "ok", "bad"] }],
      rounded: [{ rounded: ["card", "inner", "button"] }],
    },
  },
});
