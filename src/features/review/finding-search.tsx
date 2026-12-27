import { Search, X } from "lucide-react";
import type { Finding } from "./sample";

export function matchesFinding(issue: Finding, filter: string, query: string) {
  if (filter !== "All" && issue.severity !== filter) return false;
  const text = query.trim().toLowerCase();
  if (!text) return true;
  const line = /^(?:line\s*|#|:)(\d+)$/.exec(text);
  if (line) return issue.line === Number(line[1]);
  return [issue.title, issue.detail, issue.severity, "line " + issue.line].some(
    (s) => s.toLowerCase().includes(text),
  );
}

export function FindingSearch({
  query,
  change,
  count,
  total,
}: {
  query: string;
  change: (value: string) => void;
  count: number;
  total: number;
}) {
  return (
    <div className="finding-search">
      <Search aria-hidden="true" />
      <input
        aria-label="Search findings"
        placeholder="Search issues or #line"
        value={query}
        onChange={(e) => change(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") change("");
        }}
      />
      <span role="status">
        {count} of {total}
      </span>
      {query && (
        <button title="Clear search" onClick={() => change("")}>
          <X />
        </button>
      )}
    </div>
  );
}
