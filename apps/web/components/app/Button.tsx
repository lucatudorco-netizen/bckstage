import Link from "next/link";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "danger";
type Size = "lg" | "md" | "sm";

const base =
  "inline-flex items-center justify-center gap-2 font-medium tracking-[0.005em] transition-[transform,opacity,background-color,color,box-shadow] duration-300 ease-[var(--ease-out)] active:scale-[0.985] disabled:pointer-events-none disabled:opacity-40 select-none";
const variants: Record<Variant, string> = {
  primary: "bg-fg text-bg hover:bg-[#e2ded6]",
  secondary: "bg-transparent text-fg shadow-[inset_0_0_0_1px_rgb(242_239_233/0.16)] hover:bg-fg/[0.04] hover:shadow-[inset_0_0_0_1px_rgb(242_239_233/0.28)]",
  ghost: "bg-transparent text-muted font-normal hover:text-fg",
  danger: "bg-transparent text-bad shadow-[inset_0_0_0_1px_rgb(255_69_58/0.3)]",
};
const sizes: Record<Size, string> = {
  lg: "h-[52px] w-full rounded-button px-5 text-body",
  md: "h-11 rounded-button px-4 text-subhead",
  sm: "h-9 rounded-full px-4 text-subhead",
};

export function buttonClass(variant: Variant = "primary", size: Size = "lg", className?: string) {
  return cn(base, variants[variant], sizes[size], className);
}

type Common = { variant?: Variant; size?: Size; className?: string; children: React.ReactNode };

export function Button({ variant, size, className, children, ...rest }: Common & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" className={buttonClass(variant, size, className)} {...rest}>
      {children}
    </button>
  );
}

export function ButtonLink({ variant, size, className, children, href, ...rest }: Common & { href: string } & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href">) {
  return (
    <Link href={href} className={buttonClass(variant, size, className)} {...rest}>
      {children}
    </Link>
  );
}
