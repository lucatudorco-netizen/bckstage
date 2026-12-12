import Link from "next/link";

type ScreenPlaceholderProps = {
  title: string;
  route: string;
  /** Task card that builds this screen, e.g. "A3" (plan/tasks/track-a.md). */
  task: string;
  description: string;
  links?: { href: string; label: string }[];
};

/** Temporary screen from P0. Each one is replaced by its task in Track A. */
export function ScreenPlaceholder({ title, route, task, description, links }: ScreenPlaceholderProps) {
  return (
    <div className="flex flex-1 flex-col gap-4 px-5 pt-[calc(env(safe-area-inset-top)+1.5rem)] pb-6">
      <p className="font-mono text-xs text-muted-foreground">{route}</p>
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      <p className="text-sm text-muted-foreground">{description}</p>
      <p className="rounded-lg border border-dashed border-border px-3 py-2 text-xs text-muted-foreground">
        Placeholder from P0. Built in task <span className="font-semibold text-foreground">{task}</span>.
      </p>
      {links && links.length > 0 && (
        <ul className="mt-2 flex flex-col gap-2">
          {links.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                className="flex min-h-12 items-center rounded-xl bg-muted px-4 text-sm font-medium"
              >
                {link.label} →
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
