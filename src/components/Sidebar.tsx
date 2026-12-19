import {
  BarChart3,
  Lightbulb,
  LogOut,
  Sparkles,
  Sprout,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/utils/cn";
import { Avatar } from "@/components/ui";

export type ViewId = "predict" | "analytics" | "improvements";

export const VIEW_LABELS: Record<ViewId, string> = {
  predict: "Predict a student",
  analytics: "Performance Analytics",
  improvements: "Improvement Suggestions",
};

interface NavItem {
  id: ViewId;
  label: string;
  icon: LucideIcon;
}

const NAV_SECTIONS: { label: string; items: NavItem[] }[] = [
  {
    label: "Workspace",
    items: [
      { id: "predict", label: "Predict a student", icon: Sparkles },
      { id: "analytics", label: "Performance Analytics", icon: BarChart3 },
      { id: "improvements", label: "Improvement Suggestions", icon: Lightbulb },
    ],
  },
];

const darkFocusClass =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sprout/70 focus-visible:ring-offset-2 focus-visible:ring-offset-forest-deep";

export function Sidebar({
  active,
  onNavigate,
  onClose,
  onLogout,
  userName,
  userEmail,
  className,
}: {
  active: ViewId;
  onNavigate: (view: ViewId) => void;
  onClose?: () => void;
  onLogout?: () => void;
  userName?: string;
  userEmail?: string;
  className?: string;
}) {
  return (
    <aside className={cn("flex-col overflow-hidden bg-forest-deep text-paper", className)} aria-label="Primary navigation">
      <div className="flex h-full min-h-0 flex-col">
        <div className="flex shrink-0 items-center justify-between gap-3 px-6 pb-7 pt-7">
          <button
            type="button"
            onClick={() => onNavigate("predict")}
            className={cn("flex items-center gap-3 rounded-xl text-left", darkFocusClass)}
            aria-label="Scholaris — go to predictions"
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[14px] bg-sprout text-forest-deep" aria-hidden="true">
              <Sprout size={21} strokeWidth={2} />
            </span>
            <span className="block">
              <span className="block font-display text-[24px] font-medium leading-none tracking-[-0.01em] text-paper">
                scholaris
              </span>
              <span className="mt-1.5 block font-mono text-[8.5px] uppercase tracking-[0.22em] text-paper/45">
                learning analytics
              </span>
            </span>
          </button>

          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close navigation"
              className={cn(
                "grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/10 text-paper/60 transition-colors hover:border-white/20 hover:bg-white/[0.06] hover:text-paper",
                darkFocusClass,
              )}
            >
              <X size={17} aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <nav className="min-h-0 flex-1 overflow-y-auto px-4 pb-5" aria-label="Workspace sections">
          {NAV_SECTIONS.map((section, sectionIndex) => (
            <div key={section.label} className={cn(sectionIndex > 0 && "mt-7")}>
              <p className="px-3 pb-2.5 font-mono text-[9px] font-medium uppercase tracking-[0.2em] text-paper/35">
                {section.label}
              </p>
              <div className="space-y-1.5">
                {section.items.map((item) => {
                  const isActive = active === item.id;
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onNavigate(item.id)}
                      aria-current={isActive ? "page" : undefined}
                      className={cn(
                        "group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] transition-colors duration-200",
                        darkFocusClass,
                        isActive
                          ? "bg-paper font-medium text-forest-deep shadow-[0_12px_24px_-18px_rgba(0,0,0,0.55)]"
                          : "text-paper/65 hover:bg-white/[0.055] hover:text-paper",
                      )}
                    >
                      <Icon
                        size={17}
                        strokeWidth={1.8}
                        aria-hidden="true"
                        className={cn(
                          "shrink-0 transition-colors",
                          isActive ? "text-forest" : "text-paper/40 group-hover:text-paper/80",
                        )}
                      />
                      <span className="flex-1">{item.label}</span>
                      {isActive ? <span className="h-1.5 w-1.5 rounded-full bg-forest" aria-hidden="true" /> : null}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {onLogout ? (
          <div className="shrink-0 border-t border-white/10 px-4 py-4">
            <div className="flex items-center gap-3 px-2">
              <Avatar name={userName || userEmail || "User"} size="sm" />
              <div className="min-w-0">
                <p className="truncate text-[12px] font-medium text-paper">{userName || "Signed-in user"}</p>
                <p className="truncate text-[10px] text-paper/45">{userEmail}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className={cn(
                "group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] transition-colors duration-200",
                darkFocusClass,
                "mt-3 text-paper/65 hover:bg-white/[0.055] hover:text-paper",
              )}
            >
              <LogOut
                size={17}
                strokeWidth={1.8}
                aria-hidden="true"
                className="shrink-0 text-paper/40 transition-colors group-hover:text-paper/80"
              />
              <span className="flex-1">Log out</span>
            </button>
          </div>
        ) : null}
      </div>
    </aside>
  );
}
