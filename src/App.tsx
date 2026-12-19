import { useCallback, useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { cn } from "@/utils/cn";
import { Sidebar, VIEW_LABELS } from "@/components/Sidebar";
import type { ViewId } from "@/components/Sidebar";
import { Button, Eyebrow, focusRingClass } from "@/components/ui";
import { PredictView } from "@/views/Predict";
import { AnalyticsView } from "@/views/Analytics";
import { ImprovementsView } from "@/views/Improvements";
import type { PredictionResponse } from "@/lib/prediction";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { LandingPage } from "@/pages/LandingPage";
import { LoginPage } from "@/pages/LoginPage";

type AppView = "landing" | "login" | "dashboard";
type AuthMode = "login" | "signup";

function InfoModal({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center p-4 sm:items-center">
      <button
        type="button"
        aria-label="Close dialog"
        tabIndex={-1}
        onClick={onClose}
        className="fade-in absolute inset-0 cursor-default bg-forest-deep/45 backdrop-blur-[2px]"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="info-dialog-title"
        className="modal-enter relative w-full max-w-[480px] rounded-[26px] border border-line bg-card p-6 shadow-float sm:p-7"
      >
        <div className="flex items-start justify-between gap-5">
          <div>
            <Eyebrow>About this workspace</Eyebrow>
            <h2
              id="info-dialog-title"
              className="mt-3 font-display text-[32px] font-medium leading-[1.02] tracking-[-0.02em]"
            >
              A front-row seat to the model.
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close about dialog"
            className={cn(
              "grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line text-ink-soft transition-colors hover:border-forest/25 hover:bg-paper/70 hover:text-ink",
              focusRingClass,
            )}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 space-y-3 text-[12.5px] leading-relaxed text-ink-soft">
          <p>
            Scholaris is a student performance workspace. The prediction form sends academic inputs to a Python API and{" "}
            <span className="font-medium text-ink">Random Forest model trained from the provided CSV</span>.
          </p>
          <p>
            The dataset included with this project is synthetic, so predictions are for demonstration and should not be
            used to make high-stakes academic decisions.
          </p>
        </div>

        <div className="mt-5 rounded-[18px] border border-line bg-paper/55 p-4 text-[11.5px] leading-relaxed text-ink-soft">
          <span className="font-medium text-ink">Local backend required.</span> Start the Python API and the Vite app
          using the setup commands in README.md to run predictions.
        </div>

        <Button className="mt-6 w-full" onClick={onClose}>
          Back to the workspace
        </Button>
      </div>
    </div>
  );
}

function AppContent() {
  const { user, isLoading, logout } = useAuth();
  const [view, setView] = useState<ViewId>("predict");
  const [latestPrediction, setLatestPrediction] = useState<PredictionResponse | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const [appView, setAppView] = useState<AppView>("landing");
  const [authMode, setAuthMode] = useState<AuthMode>("signup");

  const navigate = useCallback((next: ViewId) => {
    setView(next);
    setMobileNavOpen(false);
  }, []);

  const handleLogout = useCallback(async () => {
    const result = await logout();
    if (!result.ok) {
      setLogoutError(result.error ?? "Could not sign out. Please try again.");
      return;
    }
    setLogoutError(null);
    setMobileNavOpen(false);
    setInfoOpen(false);
    setView("predict");
    setLatestPrediction(null);
    setAppView("landing");
  }, [logout]);

  useEffect(() => {
    if (isLoading) return;
    if (user && appView !== "dashboard") setAppView("dashboard");
    else if (!user && appView === "dashboard") setAppView("landing");
  }, [appView, isLoading, user]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [view, appView]);

  const overlayOpen = mobileNavOpen || infoOpen;

  useEffect(() => {
    if (!overlayOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [overlayOpen]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      if (infoOpen) {
        setInfoOpen(false);
      } else if (mobileNavOpen) {
        setMobileNavOpen(false);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [infoOpen, mobileNavOpen]);

  if (isLoading) {
    return (
      <div className="grid min-h-screen place-items-center bg-paper text-[13px] text-ink-soft">
        Checking your session…
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-paper font-sans text-ink">
      {appView === "landing" ? (
        <LandingPage
          onGoToLogin={() => {
            setAuthMode("login");
            setAppView("login");
          }}
          onGoToSignup={() => {
            setAuthMode("signup");
            setAppView("login");
          }}
        />
      ) : appView === "login" ? (
        <LoginPage
          key={authMode}
          initialMode={authMode}
          onGoToLanding={() => setAppView("landing")}
          onAuthSuccess={() => setAppView("dashboard")}
        />
      ) : (
        <>
          <Sidebar
            active={view}
            onNavigate={navigate}
            onLogout={handleLogout}
            userName={user?.name ?? ""}
            userEmail={user?.email ?? ""}
            className="fixed inset-y-0 left-0 z-40 hidden w-[256px] lg:flex"
          />

          {mobileNavOpen ? (
            <div className="lg:hidden">
              <div
                className="fade-in fixed inset-0 z-40 bg-forest-deep/45 backdrop-blur-[2px]"
                onClick={() => setMobileNavOpen(false)}
                aria-hidden="true"
              />
              <Sidebar
                active={view}
                onNavigate={navigate}
                onClose={() => setMobileNavOpen(false)}
                onLogout={handleLogout}
                userName={user?.name ?? ""}
                userEmail={user?.email ?? ""}
                className="sheet-enter fixed inset-y-0 left-0 z-50 flex w-[280px] max-w-[86vw] lg:hidden"
              />
            </div>
          ) : null}

          <div className="flex min-h-screen flex-col lg:pl-[256px]">
            <header className="sticky top-0 z-30 border-b border-line/70 bg-paper/90 backdrop-blur-md">
              <div className="mx-auto flex h-16 w-full max-w-[1320px] items-center gap-3 px-5 sm:px-8 xl:px-10">
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(true)}
                  aria-label="Open navigation"
                  className={cn(
                    "grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line bg-card/60 text-ink transition-colors hover:border-forest/25 hover:text-forest lg:hidden",
                    focusRingClass,
                  )}
                >
                  <Menu size={18} aria-hidden="true" />
                </button>

                <div className="min-w-0">
                  <p className="font-mono text-[9px] font-medium uppercase tracking-[0.18em] text-ink-soft/65">
                    <span className="hidden sm:inline">Student performance prediction</span>
                    <span className="sm:hidden">Scholaris · learning analytics</span>
                  </p>
                  <p className="mt-0.5 truncate text-[13px] font-medium text-ink">{VIEW_LABELS[view]}</p>
                </div>
              </div>
            </header>

            <div className="flex-1">
              {logoutError ? (
                <p
                  role="alert"
                  className="mx-auto mt-4 w-full max-w-[1320px] px-5 text-[12px] text-[#A04F35] sm:px-8 xl:px-10"
                >
                  {logoutError}
                </p>
              ) : null}
              <main
                id="main-content"
                key={view}
                className="page-enter mx-auto w-full max-w-[1320px] px-5 pb-4 pt-8 sm:px-8 xl:px-10"
              >
                {view === "predict" ? (
                  <PredictView onPredictionComplete={setLatestPrediction} />
                ) : null}
                {view === "analytics" ? (
                  <AnalyticsView
                    prediction={latestPrediction}
                    onGoToPredict={() => navigate("predict")}
                  />
                ) : null}
                {view === "improvements" ? (
                  <ImprovementsView
                    prediction={latestPrediction}
                    onGoToPredict={() => navigate("predict")}
                  />
                ) : null}
              </main>
            </div>

            <footer className="mx-auto flex w-full max-w-[1320px] flex-col gap-1.5 px-5 pb-7 pt-2 text-[10.5px] leading-relaxed text-ink-soft/60 sm:flex-row sm:items-center sm:justify-between sm:px-8 xl:px-10">
              <span>© 2026 Scholaris · Student Performance Prediction</span>
              <span>Student predictions are served by the local Python model</span>
            </footer>
          </div>

          {infoOpen ? <InfoModal onClose={() => setInfoOpen(false)} /> : null}
        </>
      )}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

