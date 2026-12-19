export const PREDICTION_FIELDS = [
  { key: "semester", label: "Current semester", min: 1, max: 8, step: 1, hint: "Semester number" },
  { key: "previous_sgpa", label: "Previous semester SGPA", min: 0, max: 10, step: 0.01, hint: "Out of 10" },
  { key: "previous_cgpa", label: "Previous CGPA", min: 0, max: 10, step: 0.01, hint: "Out of 10" },
  { key: "previous_backlogs", label: "Previous backlogs", min: 0, max: 20, step: 1, hint: "Number of backlogs" },
  { key: "subjects_registered", label: "Subjects registered", min: 1, max: 20, step: 1, hint: "This semester" },
  { key: "attendance_percentage", label: "Attendance", min: 0, max: 100, step: 0.1, hint: "Percent" },
  { key: "average_study_hours_per_day", label: "Average daily study", min: 0, max: 24, step: 0.1, hint: "Hours per day" },
  { key: "weekly_study_hours", label: "Weekly study hours", min: 0, max: 168, step: 0.1, hint: "Hours per week" },
  { key: "study_consistency_score", label: "Study consistency", min: 0, max: 100, step: 0.1, hint: "Score from 0 to 100" },
  { key: "assignment_completion_percentage", label: "Assignment completion", min: 0, max: 100, step: 0.1, hint: "Percent completed" },
  { key: "internal_marks_out_of_50", label: "Internal assessment marks", min: 0, max: 50, step: 0.1, hint: "Out of 50" },
  { key: "assignment_marks_out_of_20", label: "Assignment marks", min: 0, max: 20, step: 0.1, hint: "Out of 20" },
  { key: "practical_marks_out_of_30", label: "Practical marks", min: 0, max: 30, step: 0.1, hint: "Out of 30" },
  { key: "quiz_average_percentage", label: "Quiz average", min: 0, max: 100, step: 0.1, hint: "Percent" },
] as const;

export type PredictionField = (typeof PREDICTION_FIELDS)[number]["key"];
export type PredictionFormValues = Record<PredictionField, string>;
export type PredictionInput = Record<PredictionField, number>;
export type PredictionRequest = PredictionInput & { student_reference: string | null };

export interface PredictionHistoryItem {
  id: number;
  student_reference: string;
  prediction_date: string;
  predicted_outcome: "Pass" | "Fail";
  pass_probability: number;
  fail_probability: number;
  risk_band: "On track" | "Watch" | "Needs support";
  model: string;
}

export interface PredictionResponse extends PredictionHistoryItem {
  input_features: PredictionInput;
  dataset_records: number;
  training_records: number;
}

export function emptyPredictionForm(): PredictionFormValues {
  return Object.fromEntries(PREDICTION_FIELDS.map(({ key }) => [key, ""])) as PredictionFormValues;
}
