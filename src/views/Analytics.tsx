import { useEffect, useState } from "react";
import { AlertCircle, LoaderCircle } from "lucide-react";
import { Button, Card, Eyebrow, PageHero, RiskBadge } from "@/components/ui";
import { formatPercent } from "@/lib/format";
import type { DistributionBin, PerformanceAnalytics, PerformanceBin } from "@/lib/analytics";
import type { PredictionResponse } from "@/lib/prediction";

function isPerformanceBin(value: unknown): value is PerformanceBin {
  if (typeof value !== "object" || value === null) return false;
  const bin = value as Partial<PerformanceBin>;
  return (
    typeof bin.label === "string" &&
    typeof bin.total === "number" &&
    typeof bin.passed === "number" &&
    typeof bin.failed === "number" &&
    typeof bin.pass_rate === "number"
  );
}

function isDistributionBin(value: unknown): value is DistributionBin {
  if (typeof value !== "object" || value === null) return false;
  const bin = value as Partial<DistributionBin>;
  return typeof bin.label === "string" && typeof bin.count === "number";
}

function isAnalytics(value: unknown): value is PerformanceAnalytics {
  if (typeof value !== "object" || value === null) return false;
  const data = value as Partial<PerformanceAnalytics>;
  return (
    typeof data.dataset_records === "number" &&
    Array.isArray(data.outcome_distribution) &&
    data.outcome_distribution.length === 2 &&
    data.outcome_distribution.every(
      (item) =>
        typeof item === "object" &&
        item !== null &&
        (item.outcome === "Pass" || item.outcome === "Fail") &&
        typeof item.count === "number" &&
        typeof item.share === "number",
    ) &&
    Array.isArray(data.attendance_vs_outcome) &&
    data.attendance_vs_outcome.every(isPerformanceBin) &&
    Array.isArray(data.cgpa_distribution) &&
    data.cgpa_distribution.every(isDistributionBin) &&
    Array.isArray(data.study_hours_vs_outcome) &&
    data.study_hours_vs_outcome.every(isPerformanceBin) &&
    Array.isArray(data.backlogs_vs_outcome) &&
    data.backlogs_vs_outcome.every(isPerformanceBin) &&
    Array.isArray(data.semester_trends) &&
    data.semester_trends.every(isPerformanceBin)
  );
}

function OutcomeDistribution({ data }: { data: PerformanceAnalytics }) {
  const pass = data.outcome_distribution.find((item) => item.outcome === "Pass");
  const fail = data.outcome_distribution.find((item) => item.outcome === "Fail");
  if (!pass || !fail) return null;

  const passPercent = pass.share * 100;
  const chartStyle = {
    background: `conic-gradient(#5F8D6D 0% ${passPercent}%, #D98264 ${passPercent}% 100%)`,
  };

  return (
    <Card as="article" className="p-5 sm:p-6">
      <Eyebrow>Pass vs fail</Eyebrow>
      <h2 className="mt-2 font-display text-[24px] font-medium leading-tight">Outcome distribution</h2>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-8">
        <div
          className="relative grid h-40 w-40 place-items-center rounded-full"
          style={chartStyle}
          role="img"
          aria-label={`${pass.count} passed and ${fail.count} failed out of ${data.dataset_records} records`}
        >
          <div className="grid h-[112px] w-[112px] place-items-center rounded-full bg-card text-center">
            <div>
              <p className="font-display text-[28px] font-medium leading-none">
                {data.dataset_records.toLocaleString()}
              </p>
              <p className="mt-1 text-[10px] text-ink-soft">records</p>
            </div>
          </div>
        </div>
        <ul className="space-y-3">
          {[pass, fail].map((item) => (
            <li key={item.outcome} className="flex items-center gap-3">
              <span
                className={`h-2.5 w-2.5 rounded-full ${item.outcome === "Pass" ? "bg-[#5F8D6D]" : "bg-[#D98264]"}`}
                aria-hidden="true"
              />
              <span>
                <span className="block text-[12px] font-medium">{item.outcome}</span>
                <span className="text-[11px] text-ink-soft">
                  {item.count.toLocaleString()} · {formatPercent(item.share, 1)}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </Card>
  );
}

function PerformanceBars({
  title,
  eyebrow,
  description,
  bins,
}: {
  title: string;
  eyebrow: string;
  description: string;
  bins: PerformanceBin[];
}) {
  return (
    <Card as="article" className="p-5 sm:p-6">
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2 className="mt-2 font-display text-[24px] font-medium leading-tight">{title}</h2>
      <p className="mt-2 text-[11px] leading-relaxed text-ink-soft">{description}</p>
      <ul className="mt-5 space-y-3.5">
        {bins.map((bin) => (
          <li key={bin.label}>
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-[11.5px] font-medium text-ink">{bin.label}</span>
              <span className="font-mono text-[10px] tabular-nums text-ink-soft">
                {formatPercent(bin.pass_rate, 0)} pass · n={bin.total}
              </span>
            </div>
            <div
              className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#F3E2D9]"
              role="img"
              aria-label={`${bin.label}: ${bin.passed} passed, ${bin.failed} failed`}
            >
              <div
                className="h-full rounded-full bg-[#5F8D6D]"
                style={{ width: `${Math.min(100, Math.max(0, bin.pass_rate * 100))}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function CgpaDistribution({ bins }: { bins: DistributionBin[] }) {
  const maxCount = Math.max(1, ...bins.map((bin) => bin.count));
  return (
    <Card as="article" className="p-5 sm:p-6">
      <Eyebrow>Previous CGPA</Eyebrow>
      <h2 className="mt-2 font-display text-[24px] font-medium leading-tight">CGPA distribution</h2>
      <p className="mt-2 text-[11px] leading-relaxed text-ink-soft">Number of dataset records in each CGPA range.</p>
      <div className="mt-6 flex h-[190px] items-end gap-3 border-b border-line pb-2">
        {bins.map((bin) => (
          <div key={bin.label} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2">
            <span className="font-mono text-[9px] tabular-nums text-ink-soft">{bin.count}</span>
            <div
              className="w-full max-w-12 rounded-t-lg bg-forest/80"
              style={{ height: `${Math.max(3, (bin.count / maxCount) * 125)}px` }}
              role="img"
              aria-label={`${bin.label} CGPA range: ${bin.count} records`}
            />
            <span className="text-center text-[9px] text-ink-soft">{bin.label}</span>
          </div>
        ))}
      </div>
    </Card>
  );
}

function SemesterTrend({ bins }: { bins: PerformanceBin[] }) {
  const width = 620;
  const height = 235;
  const left = 38;
  const right = width - 18;
  const top = 18;
  const bottom = height - 34;
  const x = (index: number) => left + (bins.length <= 1 ? 0 : (index / (bins.length - 1)) * (right - left));
  const y = (rate: number) => bottom - rate * (bottom - top);
  const points = bins.map((bin, index) => `${x(index)},${y(bin.pass_rate)}`).join(" ");

  return (
    <Card as="article" className="p-5 sm:p-6">
      <Eyebrow>Semester trend</Eyebrow>
      <h2 className="mt-2 font-display text-[24px] font-medium leading-tight">Pass rate by semester</h2>
      <p className="mt-2 text-[11px] leading-relaxed text-ink-soft">Share of actual records marked as passed in each semester.</p>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="mt-4 block h-auto w-full"
        role="img"
        aria-label={`Pass rate by semester: ${bins.map((bin) => `semester ${bin.label}, ${formatPercent(bin.pass_rate)}`).join("; ")}`}
      >
        {[0, 0.5, 1].map((rate) => (
          <g key={rate}>
            <line x1={left} x2={right} y1={y(rate)} y2={y(rate)} stroke="#E9E3D7" strokeWidth="1" />
            <text x={left - 8} y={y(rate) + 4} textAnchor="end" fontSize="10" fill="#7B897F">
              {formatPercent(rate)}
            </text>
          </g>
        ))}
        {bins.length > 1 ? (
          <polyline points={points} fill="none" stroke="#1F4939" strokeWidth="3" strokeLinejoin="round" />
        ) : null}
        {bins.map((bin, index) => (
          <g key={bin.label}>
            <circle cx={x(index)} cy={y(bin.pass_rate)} r="5" fill="#5F8D6D" stroke="#FDFBF6" strokeWidth="2" />
            <text x={x(index)} y={y(bin.pass_rate) - 11} textAnchor="middle" fontSize="10" fill="#1F4939">
              {formatPercent(bin.pass_rate)}
            </text>
            <text x={x(index)} y={height - 10} textAnchor="middle" fontSize="10" fill="#7B897F">
              {bin.label}
            </text>
          </g>
        ))}
      </svg>
    </Card>
  );
}

function StudentPredictionAnalytics({
  prediction,
  onGoToPredict,
}: {
  prediction: PredictionResponse | null;
  onGoToPredict: () => void;
}) {
  if (!prediction) {
    return (
      <Card className="mb-6 flex flex-col items-start gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <Eyebrow>Student performance</Eyebrow>
          <h2 className="mt-2 font-display text-[22px] font-medium">Complete a prediction to see student analytics</h2>
          <p className="mt-1 text-[12px] leading-relaxed text-ink-soft">
            This section updates from the student&apos;s submitted profile and model result.
          </p>
        </div>
        <Button onClick={onGoToPredict}>Go to Predict</Button>
      </Card>
    );
  }

  const inputs = prediction.input_features;
  const metrics = [
    { label: "Attendance", value: inputs.attendance_percentage, display: `${inputs.attendance_percentage.toFixed(1)}%` },
    { label: "Previous CGPA", value: inputs.previous_cgpa * 10, display: `${inputs.previous_cgpa.toFixed(2)} / 10` },
    { label: "Study consistency", value: inputs.study_consistency_score, display: `${inputs.study_consistency_score.toFixed(1)} / 100` },
    { label: "Assignment completion", value: inputs.assignment_completion_percentage, display: `${inputs.assignment_completion_percentage.toFixed(1)}%` },
    { label: "Internal assessment", value: inputs.internal_marks_out_of_50 * 2, display: `${inputs.internal_marks_out_of_50.toFixed(1)} / 50` },
    { label: "Assignment marks", value: inputs.assignment_marks_out_of_20 * 5, display: `${inputs.assignment_marks_out_of_20.toFixed(1)} / 20` },
    { label: "Practical marks", value: (inputs.practical_marks_out_of_30 / 30) * 100, display: `${inputs.practical_marks_out_of_30.toFixed(1)} / 30` },
    { label: "Quiz average", value: inputs.quiz_average_percentage, display: `${inputs.quiz_average_percentage.toFixed(1)}%` },
  ];

  return (
    <Card className="mb-6 p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Eyebrow>Live student analytics</Eyebrow>
          <h2 className="mt-2 font-display text-[25px] font-medium leading-tight">
            {prediction.student_reference}&apos;s performance profile
          </h2>
          <p className="mt-1 text-[11px] text-ink-soft">
            Calculated from the inputs submitted for this prediction.
          </p>
        </div>
        <RiskBadge band={prediction.risk_band} />
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl bg-paper/70 p-4">
          <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-ink-soft">Predicted outcome</p>
          <p className={`mt-1 font-display text-[24px] font-medium ${prediction.predicted_outcome === "Pass" ? "text-forest" : "text-[#A04F35]"}`}>
            {prediction.predicted_outcome}
          </p>
        </div>
        <div className="rounded-xl bg-paper/70 p-4">
          <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-ink-soft">Pass probability</p>
          <p className="mt-1 font-display text-[24px] font-medium text-forest">
            {formatPercent(prediction.pass_probability, 1)}%
          </p>
        </div>
        <div className="rounded-xl bg-paper/70 p-4">
          <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-ink-soft">Weekly study</p>
          <p className="mt-1 font-display text-[24px] font-medium">
            {inputs.weekly_study_hours.toFixed(1)} <span className="text-[13px] text-ink-soft">hrs</span>
          </p>
        </div>
      </div>

      <div className="mt-6 grid gap-x-8 gap-y-4 sm:grid-cols-2">
        {metrics.map((metric) => (
          <div key={metric.label}>
            <div className="flex items-center justify-between gap-3 text-[11px]">
              <span className="font-medium text-ink">{metric.label}</span>
              <span className="tabular-nums text-ink-soft">{metric.display}</span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#E9E3D7]">
              <div
                className="h-full rounded-full bg-forest"
                style={{ width: `${Math.min(100, Math.max(0, metric.value))}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

export function AnalyticsView({
  prediction,
  onGoToPredict,
}: {
  prediction: PredictionResponse | null;
  onGoToPredict: () => void;
}) {
  const [analytics, setAnalytics] = useState<PerformanceAnalytics | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadAnalytics() {
      try {
        const response = await fetch("/api/analytics");
        let payload: unknown;
        try {
          payload = await response.json();
        } catch {
          throw new Error("The analytics service returned an unreadable response.");
        }
        if (!response.ok) {
          throw new Error(
            typeof payload === "object" && payload !== null && "detail" in payload &&
              typeof payload.detail === "string"
              ? payload.detail
              : "Could not load dataset analytics.",
          );
        }
        if (!isAnalytics(payload)) {
          throw new Error("The analytics service returned invalid data.");
        }
        if (active) setAnalytics(payload);
      } catch (requestError) {
        if (!active) return;
        setError(
          requestError instanceof TypeError
            ? "Could not reach the analytics backend. Start it using the README instructions."
            : requestError instanceof Error
              ? requestError.message
              : "Could not load dataset analytics.",
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadAnalytics();
    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <PageHero
        eyebrow="Performance analytics · prediction insights"
        title={
          <>
            Understand this student&apos;s
            <br />
            <em className="italic text-forest">performance profile.</em>
          </>
        }
        description="Review the submitted academic indicators alongside the model's predicted outcome. Dataset patterns are shown below for context."
      />

      <StudentPredictionAnalytics prediction={prediction} onGoToPredict={onGoToPredict} />

      {loading ? (
        <Card className="flex items-center gap-3 p-6 text-[13px] text-ink-soft">
          <LoaderCircle size={17} className="animate-spin" aria-hidden="true" />
          Loading analytics from the CSV…
        </Card>
      ) : error ? (
        <p role="alert" className="flex items-start gap-2 rounded-xl border border-[#EBD3C8] bg-[#F9EAE2] px-3.5 py-3 text-[12px] leading-relaxed text-[#8F3F2B]">
          <AlertCircle size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
          {error}
        </p>
      ) : analytics ? (
        <>
          <p className="mb-4 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-soft">
            {analytics.dataset_records.toLocaleString()} records · actual dataset outcomes
          </p>
          <div className="grid gap-4 xl:grid-cols-2">
            <OutcomeDistribution data={analytics} />
            <PerformanceBars
              eyebrow="Attendance vs outcome"
              title="Pass rate by attendance"
              description="Pass and fail counts grouped by attendance percentage."
              bins={analytics.attendance_vs_outcome}
            />
            <CgpaDistribution bins={analytics.cgpa_distribution} />
            <PerformanceBars
              eyebrow="Study hours vs performance"
              title="Pass rate by weekly study"
              description="Pass and fail counts grouped by reported study hours per week."
              bins={analytics.study_hours_vs_outcome}
            />
            <PerformanceBars
              eyebrow="Previous backlogs"
              title="Pass rate by backlog count"
              description="Actual outcomes grouped by the number of previous backlogs."
              bins={analytics.backlogs_vs_outcome}
            />
            <SemesterTrend bins={analytics.semester_trends} />
          </div>
          <p className="mt-5 text-[10.5px] leading-relaxed text-ink-soft/70">
            These charts summarize actual labels in the included synthetic dataset; they are descriptive and do not imply causation.
          </p>
        </>
      ) : null}
    </>
  );
}
