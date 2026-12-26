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
export type Report = {
  issues: Finding[];
  aiReviewed: boolean;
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
    return 0.0`;

export const sample: Report = {
  sample: true,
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
      line: 2,
      severity: "Low",
      title: "Unused import",
      detail:
        "The math module is imported but never used. Remove it to keep dependencies clear.",
    },
  ],
};
