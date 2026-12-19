import React, { useState } from "react";
import { ArrowRight, Sparkles, Users, BarChart3 } from "lucide-react";
import { Button, Card, Eyebrow } from "@/components/ui";
import { cn } from "@/utils/cn";

export function LandingPage({
  onGoToLogin,
  onGoToSignup,
}: {
  onGoToLogin: () => void;
  onGoToSignup: () => void;
}) {
  const [activeFeature, setActiveFeature] = useState<"predict" | "analytics" | "improvements">("predict");

  const features = [
    {
      id: "predict" as const,
      icon: <Sparkles size={18} strokeWidth={2} />,
      label: "Smart prediction",
      title: "Pass/Fail probability",
      description:
        "Submit 14 academic inputs and receive a prediction from a 500-tree Random Forest model trained on your dataset, with pass and fail probabilities.",
    },
    {
      id: "analytics" as const,
      icon: <BarChart3 size={18} strokeWidth={2} />,
      label: "Performance analytics",
      title: "Outcome & trend charts",
      description:
        "Visualize pass/fail distribution across attendance, CGPA, weekly study hours, backlogs, and semester trends from the actual dataset.",
    },
    {
      id: "improvements" as const,
      icon: <Users size={18} strokeWidth={2} />,
      label: "Improvement suggestions",
      title: "Rule-based recommendations",
      description:
        "Get targeted suggestions for attendance, study hours, assignments, weak subjects, internal assessment, and consistency based on the latest prediction.",
    },
  ];

  const stats = [
    { label: "Students in dataset", value: "1,000" },
    { label: "Model trees", value: "500" },
    { label: "Academic inputs", value: "14" },
    { label: "Prediction endpoints", value: "4" },
  ];

  return (
    <div className="min-h-screen bg-paper text-ink selection:bg-sprout selection:text-forest-deep">
      <nav
        className="sticky top-0 z-30 border-b border-line/60 bg-paper/80 backdrop-blur-md"
        aria-label="Main navigation"
      >
        <div className="mx-auto flex h-16 w-full max-w-[1320px] items-center gap-3 px-5 sm:px-8 xl:px-10">
          <button type="button" onClick={() => {}} aria-label="Scholaris home" className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-[14px] bg-sprout text-forest-deep" aria-hidden="true">
              <Sparkles size={16} strokeWidth={2} />
            </span>
            <span className="font-display text-[22px] font-medium leading-none tracking-[-0.01em] text-ink">
              scholaris
            </span>
          </button>
          <div className="ml-auto flex shrink-0 items-center gap-3">
            <Button variant="ghost" size="sm" onClick={onGoToLogin}>
              Sign in
            </Button>
            <Button variant="primary" size="sm" onClick={onGoToSignup}>
              Get started
            </Button>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="px-5 pt-14 pb-24 sm:px-8 xl:px-10 xl:pt-20 xl:pb-32">
        <div className="mx-auto max-w-[1320px]">
          <div className="grid gap-10 lg:grid-cols-2 lg:items-center lg:gap-14">
            <div className="order-2 lg:order-1">
              <Eyebrow>Student performance prediction</Eyebrow>
              <h1 className="mt-5 font-display text-[46px] font-medium leading-[1.0] tracking-[-0.025em] text-ink sm:text-[60px] xl:text-[72px]">
                Academic insights,{" "}
                <em className="italic text-forest">grounded in your data.</em>
              </h1>
              <p className="mt-5 max-w-[520px] text-[14px] leading-relaxed text-ink-soft sm:text-[15px]">
                Turn attendance, study hours, CGPA, and assessment records into early, actionable pass/fail
                probabilities. The backend trains a Random Forest model from your CSV on startup.
              </p>
              <div className="mt-9 flex flex-wrap gap-4">
                <Button size="md" className="px-7" onClick={onGoToSignup}>
                  Create your account <ArrowRight size={14} strokeWidth={2} aria-hidden="true" />
                </Button>
                <Button variant="outline" size="md" onClick={onGoToLogin}>
                  Sign in to workspace
                </Button>
              </div>
            </div>

            <div className="order-1 lg:order-2 relative">
              <div className="flex justify-center">
                <div className="relative max-w-md">
                  <div className="absolute -inset-1 rounded-[34px] bg-gradient-to-tr from-forest/60 via-sprout/50 to-rust/40 blur opacity-60 animate-drift" aria-hidden="true" />
                  <Card className="relative p-8 shadow-float">
                    <div className="grid gap-6">
                      <div className="flex flex-col items-center">
                        <div className="relative aspect-square w-32">
                          <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden="true">
                            <circle cx="60" cy="60" r="52" fill="none" stroke="rgba(244, 240, 230, 0.14)" strokeWidth="10" />
                            <circle cx="60" cy="60" r="52" fill="none" stroke="#1f4939" strokeWidth="10" strokeLinecap="round" strokeDasharray="326.7" strokeDashoffset="82" className="transition-all duration-1000 ease-out" />
                          </svg>
                          <span className="absolute inset-0 flex flex-col items-center justify-center">
                            <span className="tabular-nums text-[22px] font-bold text-ink">82%</span>
                            <span className="text-[11px] text-ink-soft">pass probability</span>
                          </span>
                        </div>
                        <p className="mt-4 text-center text-[12px] text-ink-soft">Model confidence for a sample student profile</p>
                      </div>
                      <div className="grid gap-4 pt-4 border-t border-line/40">
                        <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-paper/40">
                          <span className="text-[12px] text-ink-soft">Predicted outcome</span>
                          <span className="text-[12px] font-medium text-forest">Pass</span>
                        </div>
                        <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-paper/40">
                          <span className="text-[12px] text-ink-soft">Risk band</span>
                          <span className="text-[12px] font-medium text-forest">On track</span>
                        </div>
                        <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-paper/40">
                          <span className="text-[12px] text-ink-soft">Training records</span>
                          <span className="text-[12px] font-medium text-ink">800 / 1,000</span>
                        </div>
                      </div>
                    </div>
                  </Card>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="px-5 pb-20 sm:px-8 xl:px-10 xl:pb-28">
        <div className="mx-auto max-w-[1320px]">
          <div className="flex items-center justify-between mb-10">
            <div>
              <Eyebrow>What you can do</Eyebrow>
              <h2 className="mt-3 font-display text-[36px] font-medium leading-tight tracking-[-0.02em] text-ink sm:text-[44px]">
                Everything in one workspace
              </h2>
            </div>
            <div className="flex gap-2" aria-label="Feature tabs">
              {features.map((f) => (
                <button key={f.id} type="button" onClick={() => setActiveFeature(f.id)} aria-pressed={activeFeature === f.id} className={cn("flex items-center gap-2 rounded-lg border px-3 py-2 text-[12px] transition-colors", activeFeature === f.id ? "border-forest bg-forest text-paper shadow-[0_10px_20px_-12px_rgba(21,54,42,0.45)]" : "border-line/60 text-ink-soft hover:border-forest/30 hover:bg-forest/[0.03]")}>
                  {f.icon} <span className="hidden sm:inline">{f.label}</span>
                </button>
              ))}
            </div>
          </div>

          <Card className="p-0 overflow-hidden">
            <div className="grid gap-0 md:grid-cols-3 border-y border-line/40">
              {features.map((f) => {
                const active = activeFeature === f.id;
                return (
                  <button key={f.id} type="button" onClick={() => setActiveFeature(f.id)} aria-pressed={active} className={cn("group p-6 md:p-8 border-r border-b border-line/40 transition-colors hover:bg-paper/30", active ? "bg-forest/[0.05] border-forest/30" : "")}>
                    <div className="grid h-12 w-12 place-items-center rounded-xl mb-4 shrink-0 transition-colors">{active ? f.icon : React.cloneElement(f.icon as any, { className: "text-ink-soft/50" })}</div>
                    <Eyebrow className="text-[11px]">{f.label}</Eyebrow>
                    <h3 className="mt-2 font-display text-[20px] font-medium leading-tight tracking-[-0.01em] text-ink group-hover:text-forest transition-colors">{f.title}</h3>
                    <p className="mt-2 text-[12.5px] leading-relaxed text-ink-soft">{f.description}</p>
                  </button>
                );
              })}
            </div>
          </Card>
        </div>
      </section>

      {/* Stats */}
      <section className="px-5 pb-20 sm:px-8 xl:px-10 xl:pb-28">
        <div className="mx-auto max-w-[1320px]">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {stats.map((s) => (
              <div key={s.label} className="p-6 rounded-[22px] border border-line bg-card shadow-lift">
                <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-ink-soft">{s.label}</span>
                <span className="mt-1 block font-display text-[34px] font-medium leading-none tracking-[-0.02em] text-ink sm:text-[42px]">{s.value}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="px-5 pb-20 sm:px-8 xl:px-10 xl:pb-28">
        <div className="mx-auto max-w-[1320px]">
          <div className="grid gap-12 lg:grid-cols-3">
            {[1, 2, 3].map((step) => (
              <Card key={step} as="article" className="p-6 sm:p-8">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-sprout-soft text-forest font-bold text-[14px]" aria-hidden="true">{step}</span>
                <h3 className="mt-5 font-display text-[20px] font-medium leading-tight tracking-[-0.015em] text-ink">{step === 1 ? "Create your account" : step === 2 ? "Enter student profile" : "Get prediction"}</h3>
                <p className="mt-3 text-[12.5px] leading-relaxed text-ink-soft">{step === 1 ? "Sign up and sign in to access the Scholaris workspace. Your session is saved locally." : step === 2 ? "Complete the 14 academic input fields — semester, grades, attendance, study habits, and marks." : "Submit the form to the Python backend and view the model's pass/fail prediction and probabilities."}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA banner */}
      <section className="px-5 pb-24 sm:px-8 xl:px-10 xl:pb-32">
        <div className="mx-auto max-w-[1320px]">
          <Card className="relative overflow-hidden p-8 sm:p-12 xl:p-16 text-center">
            <div className="absolute inset-0 bg-gradient-to-b from-forest/5 via-forest/0 to-forest/5" aria-hidden="true" />
            <div className="relative z-10">
              <Eyebrow className="text-forest-deep">Ready to start?</Eyebrow>
              <h2 className="mt-3 font-display text-[34px] font-medium leading-tight tracking-[-0.02em] text-ink sm:text-[42px]">
                Predict your first student today
              </h2>
              <p className="mt-4 max-w-[520px] mx-auto text-[14px] leading-relaxed text-ink-soft">
                Sign up, enter a student's academic profile, and get an instant pass/fail prediction from the
                Random Forest model.
              </p>
              <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
                <Button size="md" className="px-8" onClick={onGoToSignup}>
                  Create free account <ArrowRight size={14} strokeWidth={2} aria-hidden="true" />
                </Button>
                <Button variant="outline" size="md" onClick={onGoToLogin}>
                  Sign in
                </Button>
              </div>
              <p className="mt-6 text-[11px] text-ink-soft/60">
                The dataset included with this project is synthetic and intended for demonstration only.
              </p>
            </div>
          </Card>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-line/60 bg-paper/60 px-5 pt-10 pb-8 sm:px-8 xl:px-10">
        <div className="mx-auto max-w-[1320px] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <span className="font-display text-[13px] font-medium text-ink-soft">Scholaris · Student Performance Prediction</span>
          <span className="text-[11px] text-ink-soft/50">
            Synthetic dataset · Local Python API · For demonstration only
          </span>
        </div>
      </footer>
    </div>
  );
}


