import type { LucideIcon } from "lucide-react";
import {
  AlertTriangle,
  BookOpen,
  Clock,
  RefreshCw,
  Target,
  TrendingUp,
} from "lucide-react";
import type { PredictionInput } from "./prediction";

export type ImprovementId =
  | "attendance"
  | "study-hours"
  | "assignments"
  | "weak-subjects"
  | "internal-assessment"
  | "backlogs"
  | "consistency";

export type ImprovementPriority = "high" | "medium" | "low";

export interface ImprovementSuggestion {
  id: ImprovementId;
  title: string;
  icon: LucideIcon;
  rationale: string;
  current: string;
  target: string;
  priority: ImprovementPriority;
}

interface RecommendationRule {
  id: ImprovementId;
  title: string;
  icon: LucideIcon;
  applies: (inputs: PredictionInput) => boolean;
  rationale: (inputs: PredictionInput) => string;
  current: (inputs: PredictionInput) => string;
  target: string;
  priority: (inputs: PredictionInput) => ImprovementPriority;
}

function severityPriority(ratio: number): ImprovementPriority {
  const clamped = Math.min(1, Math.max(0, ratio));
  if (clamped >= 0.33) return "high";
  if (clamped >= 0.15) return "medium";
  return "low";
}

function priorityRank(priority: ImprovementPriority): number {
  return priority === "high" ? 3 : priority === "medium" ? 2 : 1;
}

export const RECOMMENDATION_RULES: RecommendationRule[] = [
  {
    id: "attendance",
    title: "Improve attendance",
    icon: Target,
    applies: (inputs) => inputs.attendance_percentage < 75,
    rationale: (inputs) =>
      `Attendance is ${inputs.attendance_percentage.toFixed(1)}%, below the recommended 75%. Poor attendance is one of the strongest predictors of a failing grade.`,
    current: (inputs) => `${inputs.attendance_percentage.toFixed(1)}%`,
    target: "75%+",
    priority: (inputs) =>
      severityPriority((75 - inputs.attendance_percentage) / 75),
  },
  {
    id: "study-hours",
    title: "Increase daily study hours",
    icon: Clock,
    applies: (inputs) => inputs.average_study_hours_per_day < 2,
    rationale: (inputs) =>
      `Average daily study is ${inputs.average_study_hours_per_day.toFixed(1)} hours. Students who pass typically study at least 2 hours every day.`,
    current: (inputs) => `${inputs.average_study_hours_per_day.toFixed(1)} hours/day`,
    target: "2+ hours/day",
    priority: (inputs) =>
      severityPriority((2 - inputs.average_study_hours_per_day) / 2),
  },
  {
    id: "assignments",
    title: "Complete pending assignments",
    icon: BookOpen,
    applies: (inputs) => inputs.assignment_completion_percentage < 80,
    rationale: (inputs) =>
      `Assignment completion is ${inputs.assignment_completion_percentage.toFixed(1)}%. Incomplete assignments throw away easy marks that directly lift the final grade.`,
    current: (inputs) => `${inputs.assignment_completion_percentage.toFixed(1)}%`,
    target: "80%+",
    priority: (inputs) =>
      severityPriority((80 - inputs.assignment_completion_percentage) / 80),
  },
  {
    id: "weak-subjects",
    title: "Focus on weak subjects",
    icon: BookOpen,
    applies: (inputs) => inputs.quiz_average_percentage < 60,
    rationale: (inputs) =>
      `Quiz average is ${inputs.quiz_average_percentage.toFixed(1)}%, which flags weak subject areas. Prioritize revision for the subjects with the lowest quiz scores.`,
    current: (inputs) => `${inputs.quiz_average_percentage.toFixed(1)}%`,
    target: "60%+",
    priority: (inputs) => severityPriority((60 - inputs.quiz_average_percentage) / 60),
  },
  {
    id: "internal-assessment",
    title: "Improve internal assessment performance",
    icon: TrendingUp,
    applies: (inputs) => inputs.internal_marks_out_of_50 < 35,
    rationale: (inputs) => {
      const percent = (inputs.internal_marks_out_of_50 / 50) * 100;
      return `Internal assessment is ${inputs.internal_marks_out_of_50.toFixed(1)}/50 (${percent.toFixed(1)}%), below the suggested 35/50 benchmark. Internal marks contribute directly to the final result.`;
    },
    current: (inputs) => `${inputs.internal_marks_out_of_50.toFixed(1)} / 50`,
    target: "35+ / 50",
    priority: (inputs) => severityPriority((35 - inputs.internal_marks_out_of_50) / 35),
  },
  {
    id: "backlogs",
    title: "Clear previous backlogs",
    icon: AlertTriangle,
    applies: (inputs) => inputs.previous_backlogs > 0,
    rationale: (inputs) =>
      `${Math.round(inputs.previous_backlogs)} previous backlog(s) are still uncleared. Clearing backlogs removes a major risk factor before the next semester.`,
    current: (inputs) => `${Math.round(inputs.previous_backlogs)} backlog(s)`,
    target: "0 backlogs",
    priority: (inputs) =>
      inputs.previous_backlogs >= 3
        ? "high"
        : inputs.previous_backlogs === 2
          ? "medium"
          : "low",
  },
  {
    id: "consistency",
    title: "Improve study consistency",
    icon: RefreshCw,
    applies: (inputs) => inputs.study_consistency_score < 60,
    rationale: (inputs) =>
      `Study consistency is ${inputs.study_consistency_score.toFixed(1)}/100. Irregular study patterns hurt retention and exam performance more than total hours alone.`,
    current: (inputs) => `${inputs.study_consistency_score.toFixed(1)}/100`,
    target: "60+/100",
    priority: (inputs) =>
      severityPriority((60 - inputs.study_consistency_score) / 60),
  },
];

/**
 * Generate improvement suggestions for a student's submitted inputs.
 *
 * Rules are evaluated against the actual input values, ranked by severity,
 * and capped at five suggestions. Every suggestion carries the student's
 * current value and a concrete target, so the advice is tied to the inputs
 * rather than generic advice.
 */
export function generateImprovementSuggestions(
  inputs: PredictionInput,
): ImprovementSuggestion[] {
  return RECOMMENDATION_RULES.filter((rule) => rule.applies(inputs))
    .sort(
      (a, b) =>
        priorityRank(b.priority(inputs)) - priorityRank(a.priority(inputs)),
    )
    .slice(0, 5)
    .map((rule) => ({
      id: rule.id,
      title: rule.title,
      icon: rule.icon,
      rationale: rule.rationale(inputs),
      current: rule.current(inputs),
      target: rule.target,
      priority: rule.priority(inputs),
    }));
}