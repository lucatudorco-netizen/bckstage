"use client";
import { useQueryClient } from "@tanstack/react-query";
import type { NotificationSettings, NotificationType } from "@bckstage/core/contracts";
import { ErrorState, ListGroup, ListRow, Skeleton, useToast } from "@/components/app";
import { keys, useNotificationSettings, usePatchNotificationSettings } from "@/lib/queries";
import { SwitchRow } from "./Switch";
import { usePwaEnv, type PushPermission } from "./usePwaEnv";

/** One switch can cover several server types (published + failed are one choice for the artist). */
const TYPE_ROWS: { types: NotificationType[]; title: string; detail: string }[] = [
  { types: ["post_day"], title: "Post days", detail: "A few hours before your best time to post" },
  { types: ["deadline_tomorrow"], title: "Deadlines", detail: "The day before, at 10:00" },
  { types: ["missed_post"], title: "Missed posts", detail: "The morning after, with a new date" },
  { types: ["quiet_streak"], title: "Quiet streaks", detail: "When you've gone a while without posting" },
  { types: ["milestone"], title: "Milestones", detail: "When one of your numbers passes a mark" },
  { types: ["plan_ready"], title: "Plan ready", detail: "When a new plan is ready to review" },
  { types: ["needs_input"], title: "Questions from your plan", detail: "When planning stops to ask you something" },
  { types: ["published", "publish_failed"], title: "Publishing results", detail: "When a post goes live, or doesn't" },
  { types: ["daily_brief"], title: "Daily brief", detail: "Your numbers at 09:30" },
];

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Push permission, a switch per notification type and quiet hours. */
export function NotificationsSection() {
  const { data, error, isPending, refetch } = useNotificationSettings();
  const save = useSaveSettings();

  return (
    <div className="flex flex-col gap-6">
      <PermissionGroup />
      {isPending ? (
        <Skeleton className="h-[420px]" />
      ) : error ? (
        <ErrorState message={error.message} onRetry={() => void refetch()} />
      ) : (
        <>
          <ListGroup header="Send me" footer="At most 2 pushes a day. Everything else waits in your inbox on Today.">
            {TYPE_ROWS.map((row) => {
              const on = row.types.every((t) => !data.disabledTypes.includes(t));
              return (
                <SwitchRow
                  key={row.title}
                  title={row.title}
                  detail={row.detail}
                  checked={on}
                  onChange={(next) => {
                    const rest = data.disabledTypes.filter((t) => !row.types.includes(t));
                    save({ disabledTypes: next ? rest : [...rest, ...row.types] });
                  }}
                />
              );
            })}
          </ListGroup>
          <ListGroup header="Quiet hours" footer="No pushes between these times. They arrive when quiet hours end.">
            <TimeRow label="From" value={data.quietHours.start} onChange={(start) => save({ quietHours: { ...data.quietHours, start } })} />
            <TimeRow label="To" value={data.quietHours.end} onChange={(end) => save({ quietHours: { ...data.quietHours, end } })} />
          </ListGroup>
        </>
      )}
    </div>
  );
}

/** Saves right away and shows the change before the server answers; rolls back if it fails. */
function useSaveSettings() {
  const qc = useQueryClient();
  const patch = usePatchNotificationSettings();
  const toast = useToast();
  return (change: Partial<NotificationSettings>) => {
    const prev = qc.getQueryData<NotificationSettings>(keys.notificationSettings);
    if (prev) qc.setQueryData<NotificationSettings>(keys.notificationSettings, { ...prev, ...change });
    patch.mutate(change, {
      onError: () => {
        if (prev) qc.setQueryData(keys.notificationSettings, prev);
        toast({ text: "That change didn't save. Check your connection and try again." });
      },
    });
  };
}

function TimeRow({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const id = `quiet-${label.toLowerCase()}`;
  return (
    <div className="flex min-h-[52px] items-center justify-between gap-3 px-4 py-2">
      <label htmlFor={id} className="text-body">{label}</label>
      <input
        id={id}
        type="time"
        value={value}
        step={900}
        onChange={(e) => TIME.test(e.target.value) && onChange(e.target.value)}
        className="h-9 rounded-inner bg-raised px-3 text-body tabular-nums text-fg [color-scheme:dark]"
      />
    </div>
  );
}

/** The browser-level permission, with the iPhone install requirement spelled out. */
function PermissionGroup() {
  const { env, requestPermission } = usePwaEnv();
  if (!env) return <Skeleton className="h-[52px]" />;

  const needsInstall = env.ios && !env.standalone;
  return (
    <ListGroup header="Notifications" footer={permissionFooter(env.permission, needsInstall)}>
      {needsInstall ? (
        <ListRow title="Install Backstage first" subtitle="On iPhone, notifications only work from the Home Screen app (iOS 16.4 or later)." href="/install" />
      ) : (
        <ListRow
          title="Push notifications"
          trailing={<PermissionState permission={env.permission} />}
          {...(env.permission === "default" || env.permission === "unavailable" ? { onClick: () => void requestPermission() } : {})}
        />
      )}
    </ListGroup>
  );
}

function PermissionState({ permission }: { permission: PushPermission }) {
  if (permission === "granted") return <span>On</span>;
  if (permission === "denied") return <span>Blocked</span>;
  if (permission === "unsupported") return <span>Not supported</span>;
  if (permission === "unavailable") return <span className="font-semibold text-fg">Try again</span>;
  return <span className="font-semibold text-fg">Turn on</span>;
}

function permissionFooter(permission: PushPermission, needsInstall: boolean) {
  if (needsInstall) return "Open Backstage from its Home Screen icon, then turn notifications on here.";
  if (permission === "denied") return "Notifications are blocked for Backstage. Allow them in your phone's Settings, or in this browser's site settings.";
  if (permission === "unsupported") return "This browser can't show notifications. Your inbox on Today still gets everything.";
  if (permission === "granted") return "Choose below which ones reach your lock screen.";
  if (permission === "unavailable") return "Couldn't turn notifications on for this device. Your inbox on Today still gets everything.";
  return "I only nudge you about things that need you: post days, deadlines and finished plans.";
}
