/** Temp dirs and safe output writes (never overwrite an input, never leave half files). */
import { randomBytes } from "node:crypto";
import { mkdir, mkdtemp, rename, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { VideoError } from "./run";

/** Runs `fn` with a fresh temp dir that is always removed afterwards. */
export async function withTempDir<T>(fn: (dir: string) => Promise<T>): Promise<T> {
  const dir = await mkdtemp(path.join(tmpdir(), "bckstage-video-"));
  try {
    return await fn(dir);
  } finally {
    await rm(dir, { recursive: true, force: true }).catch(() => {});
  }
}

export async function assertReadableFile(absPath: string): Promise<void> {
  if (!path.isAbsolute(absPath)) throw new VideoError("invalid_input", "We couldn't find this file.", { command: `path not absolute: ${absPath}` });
  const s = await stat(absPath).catch(() => null);
  if (!s || !s.isFile() || s.size === 0) throw new VideoError("invalid_input", "We couldn't find this file.", { command: `missing file: ${absPath}` });
}

/**
 * Writes an output through a hidden temp sibling, then renames it into place.
 * Refuses to target any of the inputs.
 */
export async function writeOutput(output: string, inputs: string[], write: (tmpPath: string) => Promise<void>): Promise<void> {
  if (!path.isAbsolute(output)) throw new VideoError("invalid_input", "Invalid output location.", { command: `output not absolute: ${output}` });
  const out = path.resolve(output);
  if (inputs.some((i) => path.resolve(i) === out)) {
    throw new VideoError("invalid_input", "Invalid output location.", { command: `output would overwrite input: ${output}` });
  }
  const dir = path.dirname(out);
  await mkdir(dir, { recursive: true });
  const ext = path.extname(out);
  const tmp = path.join(dir, `.${path.basename(out, ext)}.${randomBytes(4).toString("hex")}.tmp${ext}`);
  try {
    await write(tmp);
    const s = await stat(tmp).catch(() => null);
    if (!s || s.size === 0) throw new VideoError("failed", "We couldn't process this video.", { command: `empty output: ${tmp}` });
    await rename(tmp, out);
  } catch (e) {
    await rm(tmp, { force: true }).catch(() => {});
    throw e;
  }
}
