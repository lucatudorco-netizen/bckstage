import type { PlannedPost } from "@bckstage/core/contracts";

const IMAGE_FORMAT = /(image|photo|carousel|still|artwork|poster|graphic|release_promo|cover_art)/i;
const IMAGE_SCRIPT = /(?<![\p{L}])(single image|image post|photo post|still image|static image|carousel|photo dump|cover art|artwork post|poster|imagine statică|o singură imagine|postare cu (o )?(imagine|poză|fotografie)|carusel|copert[aă]|afiș)(?![\p{L}])/iu;
const VIDEO_SCRIPT = /\b(\d+\s?s\b|seconds?|video|clip|film|reel|take)\b/i;

/**
 * Whether this post is an image (the plan says "Single image post: the cover art…") rather than a video.
 * The contract has no media-type hint yet, so we read the format and the script.
 */
export function isImagePost(post: Pick<PlannedPost, "format" | "script">): boolean {
  if (IMAGE_FORMAT.test(post.format)) return true;
  const script = post.script.slice(0, 160);
  return IMAGE_SCRIPT.test(script) && !VIDEO_SCRIPT.test(script.replace(IMAGE_SCRIPT, ""));
}
