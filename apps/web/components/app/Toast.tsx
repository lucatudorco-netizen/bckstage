"use client";
import { createContext, useCallback, useContext, useRef, useState } from "react";

type ToastItem = { id: number; text: string; action?: { label: string; onClick: () => void } };
const Ctx = createContext<(t: Omit<ToastItem, "id">) => void>(() => {});

/**
 * `const toast = useToast(); toast({ text: "Approved", action: { label: "Undo", onClick } })`
 * Shown at the top like an iOS banner, so it never covers the bottom action or an open sheet.
 */
export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const n = useRef(0);
  const show = useCallback((t: Omit<ToastItem, "id">) => {
    const id = ++n.current;
    setItems((xs) => [...xs, { ...t, id }]);
    setTimeout(() => setItems((xs) => xs.filter((x) => x.id !== id)), 5000);
  }, []);
  return (
    <Ctx.Provider value={show}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 top-[max(env(safe-area-inset-top),12px)] z-[60] mx-auto flex w-full max-w-[480px] flex-col items-center gap-2 px-5">
        {items.map((t) => (
          <div key={t.id} className="pointer-events-auto flex w-full items-center justify-between gap-3 rounded-2xl bg-fg px-4 py-3 text-subhead font-medium text-bg shadow-lg animate-in fade-in slide-in-from-top-2">
            <span>{t.text}</span>
            {t.action ? (
              <button type="button" onClick={() => { t.action!.onClick(); setItems((xs) => xs.filter((x) => x.id !== t.id)); }} className="font-semibold underline underline-offset-2">
                {t.action.label}
              </button>
            ) : null}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
