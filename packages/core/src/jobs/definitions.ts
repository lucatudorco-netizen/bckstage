import type { JobStep, JobType, PublishPlatform } from "../contracts";
import { platformName } from "../services/metrics";

type StepDef = { key: string; label: string };

const STEPS: Record<JobType, StepDef[]> = {
  "persona.build": [
    { key: "connect", label: "Mă conectez la conturile tale" },
    { key: "read", label: "Citesc postările tale" },
    { key: "stats", label: "Văd ce merge la tine" },
    { key: "persona", label: "Scriu profilul tău de artist" },
    { key: "check", label: "Îl verific cu cifrele tale" },
  ],
  "timeline.generate": [
    { key: "brief", label: "Citesc profilul și obiectivul tău" },
    { key: "ideas", label: "Strâng idei din cele mai bune postări ale tale" },
    { key: "plan", label: "Pun postările în calendar" },
    { key: "critic", label: "Verific că fiecare postare ți se potrivește" },
    { key: "ready", label: "Planul tău e gata" },
  ],
  "caption.generate": [
    { key: "frames", label: "Mă uit la video-ul tău" },
    { key: "caption", label: "Scriu caption-ul în stilul tău" },
    { key: "critic", label: "Verific că sună a tine" },
  ],
  "video.edit": [
    { key: "prepare", label: "Pregătesc video-ul" },
    { key: "render", label: "Tai și decupez" },
    { key: "save", label: "Salvez varianta nouă" },
  ],
  "cover.generate": [
    { key: "brief", label: "Transform starea ta într-un brief" },
    { key: "render", label: "Fac 4 coperte" },
    { key: "save", label: "Le salvez în biblioteca ta" },
  ],
  "post.publish": [],
  "scrape.artist": [
    { key: "posts", label: "Iau ultimele tale postări" },
    { key: "metrics", label: "Actualizez cifrele tale" },
  ],
  "analytics.daily": [
    { key: "snapshots", label: "Iau cifrele de azi" },
    { key: "trends", label: "Verific trendurile și artiștii în creștere" },
    { key: "insights", label: "Scriu recomandarea de azi" },
  ],
  "reminders.tick": [{ key: "reminders", label: "Trimit memento-uri" }],
  "archive.import": [
    { key: "list", label: "Caut video-urile de pe conturile tale" },
    { key: "download", label: "Le salvez în arhiva ta" },
    { key: "done", label: "Arhiva ta e gata" },
  ],
  "refresh.generate": [
    { key: "pick", label: "Aleg cele mai bune momente din arhivă" },
    { key: "render", label: "Tai clipuri verticale noi" },
    { key: "save", label: "Le salvez în biblioteca ta" },
  ],
  "media.understand": [{ key: "read", label: "Mă uit la clip" }],
  "clip.make": [
    { key: "choose", label: "Aleg clipurile potrivite" },
    { key: "moments", label: "Găsesc momentele" },
    { key: "render", label: "Tai variantele" },
  ],
};

export function stepsFor(type: JobType, opts: { platforms?: PublishPlatform[]; postCount?: number } = {}): JobStep[] {
  if (type === "post.publish") {
    return (opts.platforms ?? []).map((p) => ({ key: p, label: `Postez pe ${platformName(p)}`, status: "pending" }));
  }
  return STEPS[type].map((s) => ({
    ...s,
    label: s.key === "read" && opts.postCount ? `Citesc postările tale (${opts.postCount})` : s.label,
    status: "pending",
  }));
}
