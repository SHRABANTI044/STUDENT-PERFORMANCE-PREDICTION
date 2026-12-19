export type RiskBand = "On track" | "Watch" | "Needs support";

export function formatPercent(probability: number, digits = 0): string {
  const clamped = Math.min(1, Math.max(0, probability));
  return `${(clamped * 100).toFixed(digits)}%`;
}

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "—";
  const first = parts[0][0] ?? "";
  const last = parts.length > 1 ? parts[parts.length - 1][0] ?? "" : "";
  return `${first}${last}`.toUpperCase();
}
