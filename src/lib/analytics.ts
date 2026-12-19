export interface OutcomeShare {
  outcome: "Pass" | "Fail";
  count: number;
  share: number;
}

export interface PerformanceBin {
  label: string;
  total: number;
  passed: number;
  failed: number;
  pass_rate: number;
}

export interface DistributionBin {
  label: string;
  count: number;
}

export interface PerformanceAnalytics {
  dataset_records: number;
  outcome_distribution: OutcomeShare[];
  attendance_vs_outcome: PerformanceBin[];
  cgpa_distribution: DistributionBin[];
  study_hours_vs_outcome: PerformanceBin[];
  backlogs_vs_outcome: PerformanceBin[];
  semester_trends: PerformanceBin[];
}
