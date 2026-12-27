export const languages: Record<string, string> = {
  py: "Python",
  js: "JavaScript",
  jsx: "JSX",
  ts: "TypeScript",
  tsx: "TSX",
  java: "Java",
  go: "Go",
  rs: "Rust",
  c: "C",
  cpp: "C++",
  json: "JSON",
};
export type Finding = {
  line: number;
  severity: "High" | "Medium" | "Low";
  title: string;
  detail: string;
};
export const dimensions = [
  "reliability",
  "maintainability",
  "readability",
  "performance",
  "testability",
] as const;
export type Report = {
  score?: number | null;
  dimensions?: Record<(typeof dimensions)[number], number> | null;
  security?: {
    riskScore: number;
    vulnerabilities: {
      title: string;
      severity: string;
      detail: string;
      recommendation?: string;
    }[];
  };
  issues: Finding[];
  aiReviewed: boolean;
  localOnly?: boolean;
  appliedRevision?: boolean;
  cleanupAvailable?: boolean;
  aiWarning?: string;
  sample?: boolean;
};
export const example = `# Order processing utilities
import math


def calculate_average(orders):
    total = sum(order["amount"] for order in orders)
    return total / len(orders)


def add_order(order, history=[]):
    history.append(order)
    return history


def get_discount(amount):
    if amount > 1000:
        return 0.15
    elif amount > 500:
        return 0.10
    return 0.0


def largest_order(orders):
    return max(orders, key=lambda order: order["amount"])


def order_count(orders):
    return len([order for order in orders])`;

export const sample: Report = {
  sample: true,
  score: 76,
  dimensions: {
    reliability: 62,
    maintainability: 78,
    readability: 92,
    performance: 84,
    testability: 65,
  },
  aiReviewed: false,
  issues: [
    {
      line: 7,
      severity: "High",
      title: "Division by zero",
      detail:
        "An empty list of orders causes a ZeroDivisionError. Check the list before dividing.",
    },
    {
      line: 10,
      severity: "Medium",
      title: "Mutable default argument",
      detail:
        "The history list is shared across calls. Use None and create a new list inside the function.",
    },
    {
      line: 24,
      severity: "Medium",
      title: "Empty collection passed to max()",
      detail:
        "An empty sequence raises ValueError. Define how an absent largest order should be represented.",
    },
    {
      line: 2,
      severity: "Low",
      title: "Unused import",
      detail:
        "The math module is imported but never used. Remove it to keep dependencies clear.",
    },
    {
      line: 28,
      severity: "Low",
      title: "Unnecessary list allocation",
      detail:
        "For a list of orders, use len(orders) directly instead of copying it.",
    },
    {
      line: 16,
      severity: "Low",
      title: "Hardcoded discount thresholds",
      detail:
        "Name the thresholds so the discount policy is easier to review and update.",
    },
  ],
};
