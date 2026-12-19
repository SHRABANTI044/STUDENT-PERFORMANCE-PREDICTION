import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/utils/cn";
import type { RiskBand } from "@/lib/format";
import { formatPercent, initialsOf } from "@/lib/format";

/* -------------------------------------------------------------------------- */
/* Tokens                                                                     */
/* -------------------------------------------------------------------------- */

export const cardSurface =
  "rounded-[24px] border border-line bg-card shadow-lift";

export const eyebrowClass =
  "font-mono text-[10px] font-medium uppercase tracking-[0.17em] text-ink-soft";

export const focusRingClass =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/55 focus-visible:ring-offset-2 focus-visible:ring-offset-paper";

export const selectClass = cn(
  "h-11 w-full appearance-none rounded-xl border border-line bg-paper/55 pl-3.5 pr-9 text-[12.5px] text-ink transition-colors",
  "hover:border-forest/30 focus-visible:border-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/20",
);

export const textInputClass = cn(
  "h-11 w-full rounded-xl border border-line bg-paper/55 px-3.5 text-[13px] text-ink placeholder:text-ink-soft/55 transition-colors",
  "hover:border-forest/30 focus-visible:border-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest/20",
);

/* -------------------------------------------------------------------------- */
/* Risk presentation                                                          */
/* -------------------------------------------------------------------------- */

export const RISK_STYLES: Record<
  RiskBand,
  { badge: string; dot: string; bar: string; color: string; headline: string }
> = {
  "On track": {
    badge: "bg-[#E8F0DD] text-[#2F5A3F]",
    dot: "bg-[#5F8D6D]",
    bar: "bg-[#5F8D6D]",
    color: "#6F9C7B",
    headline: "On track to pass",
  },
  Watch: {
    badge: "bg-[#F6ECD7] text-[#87632A]",
    dot: "bg-[#D2A044]",
    bar: "bg-[#D2A044]",
    color: "#E0AE55",
    headline: "Pass is likely, but fragile",
  },
  "Needs support": {
    badge: "bg-[#F7E2D8] text-[#A04F35]",
    dot: "bg-[#C86A4C]",
    bar: "bg-[#C86A4C]",
    color: "#E98C6C",
    headline: "At risk of not passing",
  },
};

/* -------------------------------------------------------------------------- */
/* Primitives                                                                 */
/* -------------------------------------------------------------------------- */

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn(eyebrowClass, className)}>{children}</p>;
}

export function PageHero({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  description: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <section className="mb-8 flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between xl:gap-10">
      <div className="max-w-[790px]">
        {eyebrow ? (
          <p className="flex items-center gap-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.19em] text-ink-soft">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-rust" aria-hidden="true" />
            <span>{eyebrow}</span>
          </p>
        ) : null}
        <h1 className="mt-5 font-display text-[42px] font-medium leading-[0.98] tracking-[-0.025em] text-ink sm:text-[52px] xl:text-[60px]">
          {title}
        </h1>
        <p className="mt-5 max-w-[570px] text-[14px] leading-relaxed text-ink-soft sm:text-[15px]">
          {description}
        </p>
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-3 xl:shrink-0 xl:justify-end">{actions}</div> : null}
    </section>
  );
}

type ButtonVariant = "primary" | "outline" | "ghost" | "soft" | "sprout";
type ButtonSize = "md" | "sm";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const buttonBase = cn(
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full font-medium transition-all duration-200",
  "disabled:pointer-events-none disabled:opacity-45 active:scale-[0.985]",
  focusRingClass,
);

const buttonVariants: Record<ButtonVariant, string> = {
  primary:
    "bg-forest text-paper shadow-[0_14px_26px_-18px_rgba(21,54,42,0.95)] hover:bg-forest-deep",
  outline: "border border-forest/20 bg-transparent text-forest hover:border-forest/40 hover:bg-forest/[0.045]",
  ghost: "text-ink-soft hover:bg-ink/[0.05] hover:text-ink",
  soft: "border border-line bg-card text-ink hover:border-forest/25 hover:bg-paper/60",
  sprout: "bg-sprout text-forest-deep hover:bg-[#d7ec7e]",
};

const buttonSizes: Record<ButtonSize, string> = {
  md: "h-11 px-5 text-[12.5px]",
  sm: "h-9 px-4 text-[12px]",
};

export function Button({ variant = "primary", size = "md", className, type = "button", ...props }: ButtonProps) {
  return <button type={type} className={cn(buttonBase, buttonVariants[variant], buttonSizes[size], className)} {...props} />;
}

export function Card({
  children,
  className,
  as: Tag = "section",
}: {
  children: ReactNode;
  className?: string;
  as?: "section" | "article" | "div";
}) {
  return <Tag className={cn(cardSurface, className)}>{children}</Tag>;
}

export function Avatar({
  name,
  size = "md",
  className,
}: {
  name: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const sizes = {
    sm: "h-8 w-8 text-[10px]",
    md: "h-10 w-10 text-[11.5px]",
    lg: "h-14 w-14 text-[16px]",
  } as const;

  return (
    <span
      className={cn(
        "inline-grid shrink-0 place-items-center rounded-full bg-[#E7EBDD] font-semibold uppercase leading-none tracking-[0.02em] text-forest ring-1 ring-forest/10",
        sizes[size],
        className,
      )}
      aria-hidden="true"
    >
      {initialsOf(name)}
    </span>
  );
}

export function RiskBadge({ band, className }: { band: RiskBand; className?: string }) {
  const style = RISK_STYLES[band];
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-medium leading-none",
        style.badge,
        className,
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", style.dot)} aria-hidden="true" />
      {band}
    </span>
  );
}

export function ProbabilityRing({
  value,
  color,
  track = "rgba(244, 240, 230, 0.14)",
  strokeWidth = 9,
  className,
  children,
}: {
  value: number;
  color: string;
  track?: string;
  strokeWidth?: number;
  className?: string;
  children?: ReactNode;
}) {
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - Math.min(1, Math.max(0, value)));

  return (
    <div className={cn("relative aspect-square", className)}>
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="60" cy="60" r={radius} fill="none" stroke={track} strokeWidth={strokeWidth} />
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{
            transition: "stroke-dashoffset 650ms cubic-bezier(0.22, 1, 0.36, 1), stroke 300ms ease",
          }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  );
}

export function PercentText({
  value,
  digits = 0,
  className,
}: {
  value: number;
  digits?: number;
  className?: string;
}) {
  return <span className={cn("tabular-nums", className)}>{formatPercent(value, digits)}</span>;
}
