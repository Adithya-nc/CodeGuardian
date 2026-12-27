# Architecture and security review

## Request flow

Next.js server code uses PYTHON_BACKEND_URL to call FastAPI. The factory in backend/app/main.py registers routes, exception handling and middleware. Routes assemble prompts and call the AI orchestrator, which selects providers and limits concurrent requests. The workspace saves submissions and results in browser IndexedDB. Firebase is used by the legacy history archive at `/history/archive`. Redis supports caching, request limits and RQ jobs.

### Browser history

CodeMirror paste transactions create independent snapshots, including partial inserts. Requests capture the active entry ID before starting, so late results stay with their original source when the user switches documents. The browser stores completed task output, the latest report, the latest scored review and the active revision preview. Per-entry IndexedDB transactions merge updates. A BroadcastChannel tells other open tabs when they should reread history. Existing bookmarks migrate from localStorage after the database transaction succeeds.

History is scoped to the site and browser profile. It is independent of Firebase account changes. Treat it as sensitive data on shared devices. The dashboard computes aggregates in the browser. Missing scores are excluded from averages and repeated checks of the same snapshot count once.

### Local diagnostics and revision comparison

The workspace proxy allows `POST /api/quick-scan` and `POST /api/local-cleanup` on FastAPI. Both accept `code` and `language` with the same 32 KiB limit as AI review. Both skip the AI orchestrator. Quick scan checks whether a Python cleanup reduces findings without adding new diagnostic titles or increasing any title’s count. The preview route repeats that check against the submitted source without storing a server-side copy.

Successful cleanup and Perfect Code responses include `localChecks.before` (the original local count) and `localChecks.after` (the findings on the returned source). The editor uses those findings when applying a change, discards stale scores, and keeps one undo snapshot in memory. The browser generates the patch from the displayed source and revision.

## Priorities before deployment

1. **Restrict API access.** The token verifier in backend/app/core/security.py is a placeholder. Firebase sign-in alone does not enforce access on FastAPI routes. Require verified identity and ownership checks for private data and jobs, and restrict metrics to operators.
2. **Isolate infrastructure.** docker-compose.prod.yml contains sample database credentials and publishes database and Redis ports. Supply private credentials, update both connection strings and keep those services on the internal network.
3. **Control AI costs and data sharing.** The API now initializes Redis during startup. The IP limiter in backend/app/core/middleware.py still allows requests when Redis fails. Restart after restoring Redis if startup failed to connect. Enforce quotas at the gateway and account for shared proxy IPs. Review fallback destinations before processing private code.
4. **Strengthen release checks.** next.config.ts enforces type checks but skips linting during builds. Run independent checks in CI. Pin tested Python dependency versions and remove tracked Python bytecode in a separate cleanup.

## Verification scope

The backend passed 152 tests, including duplicate finding detection, Markdown code block handling, unused import cleanup, offline Python syntax repair and runtime warnings, provider response validation, model recovery, quota retries and verification outages. These include routing checks for the 28 JSON POST endpoints, rejection of oversized and malformed uploads, local diagnostics, repair retries, concurrency limits and simulated provider cooldowns. The routing tests use mocked responses to check contracts. Separate tests assert that Quick scan and cleanup make no provider calls.

The Next.js production build and TypeScript check passed. Browser checks covered source upload, Quick scan, text and line search, severity filtering, cleanup preview, patch application, undo, line navigation, theme changes, bookmarks, fixes, diff, apply, test and documentation generation. Live examples used Groq. SambaNova rejected authentication, so successful inference there remains unverified. Firebase persistence, live Redis and queue processing, and the production Compose stack remain unverified.

The dashboard and Deep Analyzer share the same editor state while you switch views. The sample is labeled, and live quality estimates come from the review response. Unavailable dimensions are shown explicitly. The legacy API endpoints remain for compatibility. History links to the previous Firebase archive.
