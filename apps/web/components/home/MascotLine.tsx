import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { MascotMessage, MascotPose } from "@bckstage/core/contracts";
import { Mascot } from "@/components/app";

const POSE: Record<MascotPose, "idle" | "playing" | "off"> = {
  idle: "idle",
  nudge: "idle",
  thinking: "idle",
  welcome: "idle",
  hype: "playing",
  worried: "off",
  sleeping: "off",
};

/** The speaker's one-line note for today. Quiet on purpose: a row, not a card. */
export function MascotLine({ message }: { message: MascotMessage }) {
  const body = (
    <>
      <Mascot pose={POSE[message.pose]} size={30} className="shrink-0" />
      <p className="line-clamp-2 min-w-0 flex-1 text-subhead text-muted text-pretty">{message.text}</p>
      {message.deepLink ? <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-dim" strokeWidth={2.4} /> : null}
    </>
  );
  const cls = "-mx-2 flex min-h-11 items-center gap-3 rounded-inner px-2 py-1.5";
  return message.deepLink ? (
    <Link href={message.deepLink} className={`${cls} transition-colors active:bg-card`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}
