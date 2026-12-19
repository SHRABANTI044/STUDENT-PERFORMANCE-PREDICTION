import { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, ArrowRight, LoaderCircle, RefreshCw, Sparkles, TrendingUp } from "lucide-react";
import { Button, Card, Eyebrow, PageHero, RiskBadge } from "@/components/ui";
import { cn } from "@/utils/cn";
import { formatPercent } from "@/lib/format";
import {
  generateImprovementSuggestions,
  type ImprovementSuggestion,
} from "@/lib/recommendations";
import type {
  PredictionHistoryItem,
  PredictionResponse,
} from "@/lib/prediction";

type ImprovementsViewProps = {
  onGoToPredict: () => void;
  prediction: PredictionResponse | null;
};

function isHistoryItem(value: unknown): value is PredictionHistoryItem {
  if (typeof value !== "object" || value === null) return false;
  const item = value as Partial<PredictionHistoryItem>;
  return (
    typeof item.id === "number" &&
    typeof item.student_reference === "string" &&
    typeof item.prediction_date === "string" &&
    (item.predicted_outcome === "Pass" || item.predicted_outcome === "Fail") &&
    typeof item.pass_probability === "number" &&
    typeof item.fail_probability === "number" &&
    (item.risk_band === "On track" ||
      item.risk_band === "Watch" ||
      item.risk_band === "Needs support") &&
    typeof item.model === "string"
  );
}

function isPredictionResponse(value: unknown): value is PredictionResponse {
  if (!isHistoryItem(value) || typeof value !== "object" || value === null) {
    return false;
  }
  const result = value as Partial<PredictionResponse>;
  const inputFeatures = result.input_features;
  return (
    typeof inputFeatures === "object" &&
    inputFeatures !== null
  );
}

async function readApiResponse(response: Response): Promise<unknown> {
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error("The improvement suggestions service returned an unreadable response.");
  }
  if (!response.ok) throw new Error(errorMessageFromResponse(payload));
  return payload;
}

function errorMessageFromResponse(value: unknown): string {
  if (typeof value !== "object" || value === null || !("detail" in value)) {
    return "The suggestion service returned an unexpected error.";
  }
  const detail = value.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    return detail
      .map((item) =>
        typeof item === "object" && item !== null && "msg" in item &&
          typeof item.msg === "string"
          ? item.msg
          : null,
      )
      .filter((message): message is string => message !== null)
      .join(" ");
  }
  return "The suggestion service rejected the request.";
}

function formatPredictionDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

function outcomeColor(outcome: "Pass" | "Fail"): string {
  return outcome === "Pass" ? "text-[#2F5A3F] border-[#5F8D6D]" : "text-[#A04F35] border-[#C86A4C]";
}

function priorityStyle(priority: ImprovementSuggestion["priority"]) {
  switch (priority) {
    case "high":
      return {
        border: "border-[#C86A4C]",
        text: "text-[#A04F35]",
        badge: "bg-[#F7E2D8] text-[#A04F35]",
        icon: "text-[#A04F35]",
      };
    case "medium":
      return {
        border: "border-[#D2A044]",
        text: "text-[#87632A]",
        badge: "bg-[#F6ECD7] text-[#87632A]",
        icon: "text-[#87632A]",
      };
    case "low":
    default:
      return {
        border: "border-[#5F8D6D]",
        text: "text-[#2F5A3F]",
        badge: "bg-[#E8F0DD] text-[#2F5A3F]",
        icon: "text-[#2F5A3F]",
      };
  }
}

export function ImprovementsView({ onGoToPredict, prediction }: ImprovementsViewProps) {
  const [latest, setLatest] = useState<PredictionResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const active = useRef(true);

  const load = useCallback(async (isRefresh = false) => {
    if (!isRefresh) setLoading(true);
    else setRefreshing(true);
    setError(null);
    try {
      const response = await fetch("/api/history");
      const payload = await readApiResponse(response);
      if (!Array.isArray(payload) || !payload.every(isHistoryItem)) {
        throw new Error("The prediction history service returned invalid data.");
      }
      if (!active.current) return;

      let detail: PredictionResponse | null = null;
      if (payload.length > 0) {
        const detailResponse = await fetch(`/api/history/${payload[0].id}`);
        const detailPayload = await readApiResponse(detailResponse);
        if (!isPredictionResponse(detailPayload)) {
          throw new Error("The history service returned invalid prediction details.");
        }
        detail = detailPayload;
      }
      if (!active.current) return;
      setLatest(detail);
    } catch (requestError) {
      if (!active.current) return;
      setError(
        requestError instanceof TypeError
          ? "Could not reach the backend. Start it using the README instructions."
          : requestError instanceof Error
            ? requestError.message
            : "Could not load improvement suggestions.",
      );
    } finally {
      if (!active.current) return;
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (prediction) {
      setLoading(false);
      return;
    }
    active.current = true;
    void load();
    return () => {
      active.current = false;
    };
  }, [load, prediction]);

  const activePrediction = prediction ?? latest;
  const suggestions = activePrediction
    ? generateImprovementSuggestions(activePrediction.input_features)
    : [];

  return (
    <>
      <PageHero
        eyebrow="Improvement suggestions · prediction insights"
        title={
          <>
            Areas where your student may need improvement.
            <br />
            <em className="italic text-forest">Advice tied to actual inputs.</em>
          </>
        }
        description="Suggestions are generated from the student&apos;s submitted academic profile. Complete a prediction first to see tailored recommendations."
        actions={!prediction ? (
          <Button
            variant="outline"
            size="sm"
            onClick={() => void load(true)}
            disabled={refreshing || loading}
          >
            <RefreshCw size={14} className={refreshing ? "animate-spin" : ""} aria-hidden="true" />
            {refreshing ? "Refreshing…" : "Refresh"}
          </Button>
        ) : undefined}
      />

      {loading ? (
        <Card className="flex items-center gap-3 p-6 text-[13px] text-ink-soft">
          <LoaderCircle size={17} className="animate-spin" aria-hidden="true" />
          Loading latest prediction…
        </Card>
      ) : error ? (
        <p role="alert" className="flex items-start gap-2 rounded-xl border border-[#EBD3C8] bg-[#F9EAE2] px-3.5 py-3 text-[12px] leading-relaxed text-[#8F3F2B]">
          <AlertCircle size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
          {error}
        </p>
      ) : activePrediction ? (
        <>
          <div className="mb-6 rounded-xl border border-line bg-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <Eyebrow>Selected prediction</Eyebrow>
                <h3 className="mt-1 font-display text-[22px] font-medium">{activePrediction.student_reference}</h3>
                <p className="mt-1 text-[10.5px] text-ink-soft">
                  {formatPredictionDate(activePrediction.prediction_date)} &middot; {activePrediction.model} &middot;{" "}
                  <span className={outcomeColor(activePrediction.predicted_outcome).split(" ")[0]}>
                    {activePrediction.predicted_outcome}
                  </span>{" "}
                  ({formatPercent(activePrediction.pass_probability, 1)}% pass)
                </p>
              </div>
              <RiskBadge band={activePrediction.risk_band} className="bg-white/10 text-paper" />
            </div>
          </div>

          <Card as="article" className="p-5 sm:p-6">
            <div className="flex items-center justify-between gap-4 mb-5">
              <div>
                <Eyebrow>Improvement suggestions</Eyebrow>
                <h2 className="mt-1 font-display text-[24px] font-medium leading-tight">
                  Recommended focus areas
                </h2>
                <p className="mt-2 text-[11px] leading-relaxed text-ink-soft">
                  Prioritized by severity and tied to the student&apos;s actual inputs. Each suggestion shows the current value and a concrete target.
                </p>
              </div>
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink-soft">
                {suggestions.length} suggestion(s)
              </span>
            </div>

            {suggestions.length === 0 ? (
              <div className="rounded-xl border border-dashed border-line bg-card px-6 py-10 text-center">
                <div className="grid h-14 w-14 place-items-center rounded-full bg-sprout-soft text-forest mx-auto mb-4">
                  <TrendingUp size={22} aria-hidden="true" />
                </div>
                <h3 className="font-medium text-ink mb-2">No improvement areas flagged</h3>
                <p className="max-w-sm mx-auto text-[12px] leading-relaxed text-ink-soft">
                  All monitored inputs are within the recommended ranges for this student. Keep maintaining the current habits.
                </p>
              </div>
            ) : (
              <ul className="space-y-3">
                {suggestions.map((suggestion) => {
                  const style = priorityStyle(suggestion.priority);
                  const Icon = suggestion.icon;
                  return (
                    <li key={suggestion.id} className={cn(
                      "group flex items-start gap-3 rounded-xl border p-4 transition-colors",
                      style.border,
                    )}>
                      <div className="shrink-0 grid h-10 w-10 place-items-center rounded-full bg-paper text-paper">
                        <Icon size={16} strokeWidth={2} aria-hidden="true" className={style.icon} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className={cn("font-medium", style.text)}>{suggestion.title}</h4>
                          <span className={cn(
                            "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-medium leading-none",
                            style.badge,
                          )}>
                            {suggestion.priority} priority
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] leading-relaxed text-ink-soft">{suggestion.rationale}</p>
                        <div className="mt-3 flex items-center gap-6">
                          <span className="text-[10px] font-medium text-ink-soft">Current</span>
                          <span className="text-[11px] font-medium text-ink">{suggestion.current}</span>
                          <span className="text-[10px] font-medium text-ink-soft">Target</span>
                          <span className="text-[11px] font-medium text-forest">{suggestion.target}</span>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          <p className="mt-4 text-[10px] leading-relaxed text-ink-soft/70">
            Suggestions are generated from the submitted input features using a rule-based recommendation system. They are for guidance only and are not a substitute for professional academic advice.
          </p>
        </>
      ) : (
        <Card as="article" className="flex min-h-[300px] flex-col items-center justify-center p-10 text-center">
          <div className="grid h-16 w-16 place-items-center rounded-full bg-sprout-soft text-forest mx-auto mb-5">
            <Sparkles size={24} aria-hidden="true" />
          </div>
          <Eyebrow>Improvement suggestions</Eyebrow>
          <h2 className="mt-2 font-display text-[27px] font-medium leading-tight tracking-[-0.02em]">
            No prediction yet
          </h2>
          <p className="mt-3 max-w-sm text-[12px] leading-relaxed text-ink-soft">
            Submit a student profile on the Predict page to generate tailored improvement suggestions based on the actual inputs.
          </p>
          <div className="mt-6 flex items-center gap-3">
            <Button variant="primary" onClick={onGoToPredict}>
              <ArrowRight size={15} aria-hidden="true" />
              Go to Predict
            </Button>
          </div>
        </Card>
      )}
    </>
  );
}