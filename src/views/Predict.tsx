import { useCallback, useEffect, useState, type FormEvent } from "react";
import { AlertCircle, LoaderCircle, RefreshCw, Sparkles, X } from "lucide-react";
import { Button, Card, Eyebrow, PageHero, ProbabilityRing, RISK_STYLES, RiskBadge, textInputClass } from "@/components/ui";
import {
  emptyPredictionForm,
  PREDICTION_FIELDS,
} from "@/lib/prediction";
import type {
  PredictionField,
  PredictionFormValues,
  PredictionInput,
  PredictionHistoryItem,
  PredictionRequest,
  PredictionResponse,
} from "@/lib/prediction";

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
    (item.risk_band === "On track" || item.risk_band === "Watch" || item.risk_band === "Needs support") &&
    typeof item.model === "string"
  );
}

function isPredictionResponse(value: unknown): value is PredictionResponse {
  if (!isHistoryItem(value) || typeof value !== "object" || value === null) return false;
  const result = value as Partial<PredictionResponse>;
  const inputFeatures = result.input_features;
  return (
    typeof inputFeatures === "object" &&
    inputFeatures !== null &&
    PREDICTION_FIELDS.every(({ key }) => typeof inputFeatures[key] === "number") &&
    typeof result.dataset_records === "number" &&
    typeof result.training_records === "number"
  );
}

function errorMessageFromResponse(value: unknown): string {
  if (typeof value !== "object" || value === null || !("detail" in value)) {
    return "The prediction service returned an unexpected error.";
  }
  const detail = value.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    return detail
      .map((item) =>
        typeof item === "object" && item !== null && "msg" in item && typeof item.msg === "string"
          ? item.msg
          : null,
      )
      .filter((message): message is string => message !== null)
      .join(" ");
  }
  return "The prediction service rejected the submitted values.";
}

async function readApiResponse(response: Response): Promise<unknown> {
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error("The prediction service returned an unreadable response.");
  }
  if (!response.ok) throw new Error(errorMessageFromResponse(payload));
  return payload;
}

function formatPredictionDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

export function PredictView({
  onPredictionComplete,
}: {
  onPredictionComplete: (prediction: PredictionResponse) => void;
}) {
  const [formValues, setFormValues] = useState<PredictionFormValues>(emptyPredictionForm);
  const [studentReference, setStudentReference] = useState("");
  const [prediction, setPrediction] = useState<PredictionResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [history, setHistory] = useState<PredictionHistoryItem[]>([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [selectedDetail, setSelectedDetail] = useState<PredictionResponse | null>(null);
  const [detailLoadingId, setDetailLoadingId] = useState<number | null>(null);

  const refreshHistory = useCallback(async () => {
    setHistoryLoading(true);
    setHistoryError(null);
    try {
      const response = await fetch("/api/history");
      const payload = await readApiResponse(response);
      if (!Array.isArray(payload) || !payload.every(isHistoryItem)) {
        throw new Error("The prediction history service returned invalid data.");
      }
      setHistory(payload);
    } catch (historyRequestError) {
      setHistoryError(
        historyRequestError instanceof TypeError
          ? "Could not load history from the backend."
          : historyRequestError instanceof Error
            ? historyRequestError.message
            : "Could not load prediction history.",
      );
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshHistory();
  }, [refreshHistory]);

  function updateField(key: PredictionField, value: string) {
    setFormValues((current) => ({ ...current, [key]: value }));
    setPrediction(null);
    setError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPrediction(null);
    setSelectedDetail(null);
    setIsSubmitting(true);

    const features = Object.fromEntries(
      PREDICTION_FIELDS.map(({ key }) => [key, Number(formValues[key])]),
    ) as PredictionInput;
    const input: PredictionRequest = {
      ...features,
      student_reference: studentReference.trim() || null,
    };

    try {
      const response = await fetch("/api/predict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const payload = await readApiResponse(response);
      if (!isPredictionResponse(payload)) {
        throw new Error("The prediction service returned an invalid result.");
      }
      setPrediction(payload);
      setSelectedDetail(payload);
      onPredictionComplete(payload);
      const { input_features: _, dataset_records: __, training_records: ___, ...historyItem } = payload;
      setHistory((current) => [historyItem, ...current.filter((item) => item.id !== payload.id)].slice(0, 100));
    } catch (submissionError) {
      setError(
        submissionError instanceof TypeError
          ? "Could not reach the prediction backend. Start it with the instructions in README.md."
          : submissionError instanceof Error
            ? submissionError.message
            : "Prediction failed for an unknown reason.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleViewDetails(id: number) {
    setDetailLoadingId(id);
    setHistoryError(null);
    try {
      const response = await fetch(`/api/history/${id}`);
      const payload = await readApiResponse(response);
      if (!isPredictionResponse(payload)) {
        throw new Error("The history service returned invalid prediction details.");
      }
      setSelectedDetail(payload);
      onPredictionComplete(payload);
    } catch (detailsError) {
      setHistoryError(
        detailsError instanceof TypeError
          ? "Could not load prediction details from the backend."
          : detailsError instanceof Error
            ? detailsError.message
            : "Could not load prediction details.",
      );
    } finally {
      setDetailLoadingId(null);
    }
  }

  const riskStyle = prediction ? RISK_STYLES[prediction.risk_band] : null;

  return (
    <>
      <PageHero
        title={
          <>
            Student details in.
            <br />
            <em className="italic text-forest">Model result out.</em>
          </>
        }
        description="Enter the 14 academic inputs used by the trained Random Forest model. The result is calculated by the Python backend from the attached student dataset when you submit."
      />

      <div className="grid gap-5 xl:grid-cols-12 xl:items-start">
        <Card as="article" className="min-w-0 p-5 sm:p-6 xl:col-span-7">
          <div>
            <Eyebrow>Student information</Eyebrow>
            <h2 className="mt-2 font-display text-[28px] font-medium leading-[1.02] tracking-[-0.02em]">
              Academic profile
            </h2>
            <p className="mt-2 text-[12px] leading-relaxed text-ink-soft">
              All 14 model inputs are required. Add a student ID or reference to find this prediction in history.
            </p>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="mt-6 border-t border-line/75 pt-5">
              <label htmlFor="student-reference" className="mb-2 block text-[11px] font-medium text-ink-soft">
                Student ID or reference <span className="font-normal text-ink-soft/60">(optional)</span>
              </label>
              <input
                id="student-reference"
                type="text"
                value={studentReference}
                onChange={(event) => {
                  setStudentReference(event.target.value);
                  setPrediction(null);
                  setError(null);
                }}
                maxLength={80}
                autoComplete="off"
                placeholder="e.g. S0001"
                className={textInputClass}
              />
            </div>

            <div className="mt-6 grid gap-x-5 gap-y-4 sm:grid-cols-2">
              {PREDICTION_FIELDS.map((field) => (
                <div key={field.key}>
                  <label htmlFor={`student-${field.key}`} className="mb-1.5 block text-[11.5px] font-medium text-ink">
                    {field.label}
                  </label>
                  <input
                    id={`student-${field.key}`}
                    name={field.key}
                    type="number"
                    min={field.min}
                    max={field.max}
                    step={field.step}
                    required
                    value={formValues[field.key]}
                    onChange={(event) => updateField(field.key, event.target.value)}
                    className={textInputClass}
                  />
                  <p className="mt-1 text-[10px] text-ink-soft/70">{field.hint}</p>
                </div>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-line/75 pt-5">
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? (
                  <LoaderCircle size={15} className="animate-spin" aria-hidden="true" />
                ) : (
                  <Sparkles size={15} aria-hidden="true" />
                )}
                {isSubmitting ? "Running model…" : "Predict student outcome"}
              </Button>
              <span className="text-[10.5px] text-ink-soft/70">Prediction runs only after submission.</span>
            </div>

            {error ? (
              <p role="alert" className="mt-4 flex items-start gap-2 rounded-xl border border-[#EBD3C8] bg-[#F9EAE2] px-3.5 py-3 text-[12px] leading-relaxed text-[#8F3F2B]">
                <AlertCircle size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
                {error}
              </p>
            ) : null}
          </form>
        </Card>

        <div className="min-w-0 space-y-4 xl:col-span-5">
          {prediction && riskStyle ? (
            <Card as="article" className="relative overflow-hidden border-transparent bg-forest p-5 text-paper shadow-float sm:p-6">
              <div className="relative">
                <Eyebrow className="text-paper/55">Backend model result</Eyebrow>
                <div className="mt-4 flex items-center gap-3">
                  <div>
                    <h2 className="font-display text-[23px] font-medium leading-none">
                      {prediction.student_reference}
                    </h2>
                    <p className="mt-1.5 font-mono text-[9px] uppercase tracking-[0.14em] text-paper/50">
                      {prediction.model} · {formatPredictionDate(prediction.prediction_date)}
                    </p>
                  </div>
                </div>

                <div className="mt-6 flex items-center gap-5">
                  <ProbabilityRing value={prediction.pass_probability} color={riskStyle.color} className="w-[112px] shrink-0 sm:w-[132px]">
                    <span className="font-display text-[32px] font-medium leading-none tracking-[-0.03em] text-paper">
                      {Math.round(prediction.pass_probability * 100)}%
                    </span>
                    <span className="mt-1.5 font-mono text-[8px] uppercase tracking-[0.15em] text-paper/50">
                      chance to pass
                    </span>
                  </ProbabilityRing>
                  <div>
                    <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-paper/50">Predicted outcome</p>
                    <p className="mt-2 font-display text-[28px] font-medium leading-none">
                      {prediction.predicted_outcome}
                    </p>
                    <div className="mt-3">
                      <RiskBadge band={prediction.risk_band} className="bg-white/10 text-paper" />
                    </div>
                  </div>
                </div>

                <div className="mt-6 grid grid-cols-2 gap-2.5">
                  <div className="rounded-2xl border border-white/10 bg-white/[0.07] p-3.5">
                    <p className="text-[10px] text-paper/60">Pass probability</p>
                    <p className="mt-1.5 font-display text-[25px] font-medium">
                      {(prediction.pass_probability * 100).toFixed(1)}%
                    </p>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3.5">
                    <p className="text-[10px] text-paper/60">Fail probability</p>
                    <p className="mt-1.5 font-display text-[25px] font-medium">
                      {(prediction.fail_probability * 100).toFixed(1)}%
                    </p>
                  </div>
                </div>
                <p className="mt-4 text-[10.5px] leading-relaxed text-paper/60">
                  Trained on {prediction.training_records.toLocaleString()} of {prediction.dataset_records.toLocaleString()} CSV records.
                </p>
              </div>
            </Card>
          ) : (
            <Card as="article" className="flex min-h-[310px] flex-col justify-center p-6 sm:p-8">
              <div className="grid h-12 w-12 place-items-center rounded-full bg-sprout-soft text-forest">
                <Sparkles size={19} aria-hidden="true" />
              </div>
              <Eyebrow className="mt-5">Prediction result</Eyebrow>
              <h2 className="mt-2 font-display text-[27px] font-medium leading-tight tracking-[-0.02em]">
                Your result will appear here.
              </h2>
              <p className="mt-3 max-w-sm text-[12px] leading-relaxed text-ink-soft">
                Complete the student profile and submit it to get a pass/fail prediction from the trained backend model.
              </p>
            </Card>
          )}

          <Card className="p-5">
            <Eyebrow>Model and data</Eyebrow>
            <p className="mt-2 text-[12px] leading-relaxed text-ink-soft">
              The backend trains a Random Forest classifier on the provided CSV when it starts. Its predictions are based on synthetic project data and are for demonstration, not high-stakes academic decisions.
            </p>
          </Card>
        </div>
      </div>

      <Card className="mt-6 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <Eyebrow>Saved predictions</Eyebrow>
            <h2 className="mt-2 font-display text-[27px] font-medium leading-tight tracking-[-0.02em]">
              Prediction history
            </h2>
            <p className="mt-2 text-[12px] leading-relaxed text-ink-soft">
              References, academic inputs, and results are saved locally. Avoid sensitive identifiers; blank references
              are assigned an ID automatically.
            </p>
          </div>
          <Button
            variant="soft"
            size="sm"
            onClick={() => void refreshHistory()}
            disabled={historyLoading}
          >
            <RefreshCw size={14} className={historyLoading ? "animate-spin" : ""} aria-hidden="true" />
            Refresh
          </Button>
        </div>

        {historyError ? (
          <p role="alert" className="mt-4 flex items-start gap-2 rounded-xl border border-[#EBD3C8] bg-[#F9EAE2] px-3.5 py-3 text-[12px] leading-relaxed text-[#8F3F2B]">
            <AlertCircle size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
            {historyError}
          </p>
        ) : null}

        {historyLoading ? (
          <p className="mt-5 flex items-center gap-2 text-[12px] text-ink-soft">
            <LoaderCircle size={15} className="animate-spin" aria-hidden="true" />
            Loading saved predictions…
          </p>
        ) : history.length === 0 && !historyError ? (
          <p className="mt-5 rounded-xl border border-dashed border-line px-4 py-6 text-center text-[12px] text-ink-soft">
            No saved predictions yet. Submitted predictions will appear here.
          </p>
        ) : (
          <ul className="mt-5 divide-y divide-line/70">
            {history.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-medium text-ink">{item.student_reference}</p>
                  <p className="mt-1 text-[10.5px] text-ink-soft">
                    {formatPredictionDate(item.prediction_date)} · {item.model}
                  </p>
                </div>
                <div className="ml-auto flex items-center gap-3">
                  <span className={item.predicted_outcome === "Pass" ? "text-[12px] font-medium text-forest" : "text-[12px] font-medium text-[#A04F35]"}>
                    {item.predicted_outcome}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void handleViewDetails(item.id)}
                    disabled={detailLoadingId !== null}
                  >
                    {detailLoadingId === item.id ? (
                      <LoaderCircle size={13} className="animate-spin" aria-hidden="true" />
                    ) : null}
                    View details
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}

        {selectedDetail ? (
          <div className="mt-6 rounded-[20px] border border-line bg-paper/50 p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <Eyebrow>Prediction details</Eyebrow>
                <h3 className="mt-1.5 font-display text-[22px] font-medium">
                  {selectedDetail.student_reference}
                </h3>
                <p className="mt-1 text-[10.5px] text-ink-soft">
                  {formatPredictionDate(selectedDetail.prediction_date)} · {selectedDetail.model} · {selectedDetail.predicted_outcome}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close prediction details"
                onClick={() => setSelectedDetail(null)}
                className="grid h-8 w-8 place-items-center rounded-full text-ink-soft hover:bg-paper"
              >
                <X size={15} aria-hidden="true" />
              </button>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <span className="rounded-full bg-sprout-soft px-3 py-1.5 text-[11px] font-medium text-forest">
                Pass {(selectedDetail.pass_probability * 100).toFixed(1)}%
              </span>
              <span className="rounded-full bg-[#F9EAE2] px-3 py-1.5 text-[11px] font-medium text-[#8F3F2B]">
                Fail {(selectedDetail.fail_probability * 100).toFixed(1)}%
              </span>
            </div>
            <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {PREDICTION_FIELDS.map((field) => (
                <div key={field.key} className="rounded-xl border border-line/75 bg-card px-3 py-2.5">
                  <p className="text-[10px] text-ink-soft">{field.label}</p>
                  <p className="mt-1 text-[12px] font-medium text-ink">
                    {selectedDetail.input_features[field.key]}
                  </p>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </Card>
    </>
  );
}
