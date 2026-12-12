import { createHash } from "node:crypto";

/**
 * Stable UUID for a demo key ("trap/post/7"), so fixtures can reference each
 * other and re-seeding keeps the same ids. Formatted as a v5-style UUID.
 */
export function demoId(key: string): string {
  const h = createHash("sha1").update(`bckstage-demo:${key}`).digest("hex");
  const variant = ((parseInt(h.slice(16, 18), 16) & 0x3f) | 0x80).toString(16).padStart(2, "0");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-${variant}${h.slice(18, 20)}-${h.slice(20, 32)}`;
}

/** Deterministic pseudo-random numbers (mulberry32), seeded from a string. */
export function seededRandom(seed: string): () => number {
  let a = parseInt(createHash("sha1").update(seed).digest("hex").slice(0, 8), 16);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
