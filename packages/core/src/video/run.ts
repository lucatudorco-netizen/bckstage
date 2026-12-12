/**
 * Process runner for ffmpeg/ffprobe. Always spawn with an argument array:
 * no shell, so user text can never be interpreted as a command.
 */
import { spawn } from "node:child_process";

export type VideoErrorCode = "binary_missing" | "timeout" | "failed" | "invalid_input" | "aborted";

/**
 * Error thrown by every video helper. `message` is safe to show to the artist;
 * `stderrTail` and `command` are for server logs only.
 */
export class VideoError extends Error {
  readonly code: VideoErrorCode;
  readonly stderrTail: string;
  readonly command: string;
  readonly exitCode: number | null;

  constructor(code: VideoErrorCode, message: string, details: { stderrTail?: string; command?: string; exitCode?: number | null; cause?: unknown } = {}) {
    super(message, details.cause === undefined ? undefined : { cause: details.cause });
    this.name = "VideoError";
    this.code = code;
    this.stderrTail = details.stderrTail ?? "";
    this.command = details.command ?? "";
    this.exitCode = details.exitCode ?? null;
  }
}

/** Binaries: PATH by default (Homebrew locally, apt in Docker); overridable for odd setups. */
export const FFMPEG = process.env.FFMPEG_PATH || "ffmpeg";
export const FFPROBE = process.env.FFPROBE_PATH || "ffprobe";

export type RunOptions = {
  /** Kill the process after this many ms (default 10 min). */
  timeoutMs?: number;
  /** Called for every complete stderr line (ffmpeg logs analysis results there). */
  onStderrLine?: (line: string) => void;
  /** Called for every complete stdout line (used for `-progress pipe:1`). */
  onStdoutLine?: (line: string) => void;
  /** Keep stdout in memory and return it (ffprobe JSON). Default true. */
  collectStdout?: boolean;
  signal?: AbortSignal;
};

export type RunResult = { stdout: string; stderrTail: string };

const STDERR_TAIL_BYTES = 4000;
const STDOUT_MAX_BYTES = 32 * 1024 * 1024;

/** Line splitter that keeps a partial trailing line between chunks. */
function lineReader(cb: ((line: string) => void) | undefined) {
  let buf = "";
  return {
    push(chunk: string) {
      if (!cb) return;
      buf += chunk;
      let i: number;
      while ((i = buf.search(/[\r\n]/)) >= 0) {
        const line = buf.slice(0, i);
        buf = buf.slice(i + 1);
        if (line) cb(line);
      }
    },
    flush() {
      if (cb && buf) cb(buf);
      buf = "";
    },
  };
}

export function run(cmd: string, args: string[], opts: RunOptions = {}): Promise<RunResult> {
  const timeoutMs = opts.timeoutMs ?? 10 * 60_000;
  const collectStdout = opts.collectStdout ?? true;
  const command = `${cmd} ${args.join(" ")}`;

  return new Promise<RunResult>((resolve, reject) => {
    let stdout = "";
    let stdoutBytes = 0;
    let stderrTail = "";
    let settled = false;
    let timedOut = false;
    let aborted = false;

    const child = spawn(cmd, args, { stdio: ["ignore", "pipe", "pipe"], windowsHide: true });
    const outLines = lineReader(opts.onStdoutLine);
    const errLines = lineReader(opts.onStderrLine);

    const finish = (err: VideoError | null) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      opts.signal?.removeEventListener("abort", onAbort);
      if (err) reject(err);
      else resolve({ stdout, stderrTail });
    };

    const timer = setTimeout(() => {
      timedOut = true;
      child.kill("SIGKILL");
    }, timeoutMs);

    const onAbort = () => {
      aborted = true;
      child.kill("SIGKILL");
    };
    if (opts.signal?.aborted) onAbort();
    else opts.signal?.addEventListener("abort", onAbort, { once: true });

    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    child.stdout.on("data", (chunk: string) => {
      if (collectStdout && stdoutBytes < STDOUT_MAX_BYTES) {
        stdout += chunk;
        stdoutBytes += chunk.length;
      }
      outLines.push(chunk);
    });
    child.stderr.on("data", (chunk: string) => {
      stderrTail = (stderrTail + chunk).slice(-STDERR_TAIL_BYTES);
      errLines.push(chunk);
    });

    child.on("error", (e: NodeJS.ErrnoException) => {
      if (e.code === "ENOENT") {
        finish(new VideoError("binary_missing", "Video tools are not installed on the server.", { command, cause: e }));
      } else {
        finish(new VideoError("failed", "We couldn't process this video.", { command, cause: e }));
      }
    });

    child.on("close", (code) => {
      outLines.flush();
      errLines.flush();
      if (timedOut) {
        finish(new VideoError("timeout", "Processing took too long. Try a shorter clip.", { command, stderrTail, exitCode: code }));
      } else if (aborted) {
        finish(new VideoError("aborted", "Processing was cancelled.", { command, stderrTail, exitCode: code }));
      } else if (code !== 0) {
        finish(new VideoError("failed", "We couldn't process this video.", { command, stderrTail, exitCode: code }));
      } else {
        finish(null);
      }
    });
  });
}

/** Common ffmpeg prefix: quiet banner, no interactive stdin, errors + our info parsing. */
export const FFMPEG_BASE = ["-hide_banner", "-nostdin", "-y"] as const;
