"use client";
import { useQueryClient } from "@tanstack/react-query";
import type { NotificationSettings, NotificationType } from "@bckstage/core/contracts";
import { ErrorState, ListGroup, ListRow, Skeleton, useToast } from "@/components/app";
import { keys, useNotificationSettings, usePatchNotificationSettings } from "@/lib/queries";
import { SwitchRow } from "./Switch";
import { usePwaEnv, type PushPermission } from "./usePwaEnv";

/** One switch can cover several server types (published + failed are one choice for the artist). */
const TYPE_ROWS: { types: NotificationType[]; title: string; detail?: string }[] = [
  { types: ["post_day"], title: "Zile de postare", detail: "Cu câteva ore înainte" },
  { types: ["deadline_tomorrow"], title: "Termene", detail: "Cu o zi înainte, la 10:00" },
  { types: ["missed_post"], title: "Postări ratate", detail: "A doua zi, cu o dată nouă" },
  { types: ["quiet_streak"], title: "Pauze lungi", detail: "Când n-ai mai postat de ceva vreme" },
  { types: ["milestone"], title: "Praguri atinse", detail: "Când o cifră de-a ta trece de un prag" },
  { types: ["plan_ready"], title: "Plan gata" },
  { types: ["needs_input"], title: "Întrebări despre plan" },
  { types: ["published", "publish_failed"], title: "Rezultatul publicării" },
  { types: ["daily_brief"], title: "Rezumatul zilei", detail: "Cifrele tale la 09:30" },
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
          <ListGroup header="Ce primești" footer="Cel mult 2 pe zi. Restul le găsești în Azi.">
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
          <ListGroup header="Ore de liniște">
            <TimeRow label="De la" value={data.quietHours.start} onChange={(start) => save({ quietHours: { ...data.quietHours, start } })} />
            <TimeRow label="Până la" value={data.quietHours.end} onChange={(end) => save({ quietHours: { ...data.quietHours, end } })} />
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
        toast({ text: "Nu s-a salvat. Verifică internetul și încearcă din nou." });
      },
    });
  };
}

function TimeRow({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const id = `quiet-${label.toLowerCase().replace(/\s+/g, "-")}`;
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
    <ListGroup header="Notificări" footer={permissionFooter(env.permission, needsInstall)}>
      {needsInstall ? (
        <ListRow title="Instalează întâi Backstage" subtitle="Pe iPhone, notificările merg doar din aplicația instalată (iOS 16.4+)." href="/install" />
      ) : (
        <ListRow
          title="Notificări pe telefon"
          trailing={<PermissionState permission={env.permission} />}
          {...(env.permission === "default" || env.permission === "unavailable" ? { onClick: () => void requestPermission() } : {})}
        />
      )}
    </ListGroup>
  );
}

function PermissionState({ permission }: { permission: PushPermission }) {
  if (permission === "granted") return <span>Pornite</span>;
  if (permission === "denied") return <span>Blocate</span>;
  if (permission === "unsupported") return <span>Indisponibile</span>;
  if (permission === "unavailable") return <span className="font-semibold text-fg">Reîncearcă</span>;
  return <span className="font-semibold text-fg">Pornește</span>;
}

function permissionFooter(permission: PushPermission, needsInstall: boolean): string | undefined {
  if (needsInstall || permission === "granted") return undefined;
  if (permission === "denied") return "Sunt blocate. Le poți permite din Setările telefonului.";
  if (permission === "unsupported") return "Browserul ăsta nu arată notificări. Le găsești oricum în Azi.";
  if (permission === "unavailable") return "Nu le-am putut porni pe acest telefon. Le găsești oricum în Azi.";
  return "Te anunț doar când e nevoie de tine.";
}
