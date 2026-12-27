# CodeGuardian

CodeGuardian reviews one source file at a time. It combines local diagnostics with model suggestions, then checks proposed fixes before you compare or apply them. Only submit code you can share with the configured providers.

## Review a file

Open the Dashboard at `/` for an illustrative report or go straight to `/analyzer` for the editor.

1. Choose **New analysis**. Drop a UTF-8 file into the workspace or paste code and choose the language.
2. Select **Analyze code** or press Ctrl/⌘ + Enter. The report combines a health score, estimated quality dimensions and issue counts. In local-only mode, AI scores are unavailable. **Run security check** requests a separate assessment.
3. Filter by severity. Expand a finding to jump to its line in **Deep Analyzer**. Editing clears the current report.
4. Choose **Perfect Code** and compare changes before applying a revision. Run project tests before merging.
5. Use the sidebar to generate tests or Markdown documentation. Bookmarking saves the source and report in this browser. Open **History** to restore or remove a saved report. The download button exports report JSON.

You can paste a single Markdown code block into an empty editor or replace the full selection. The editor removes matching Markdown fences before analysis and numbers the lines of the actual source. A language label matching the selected language also works if the closing fence was left out. Paste only one block at a time. Prose, multiple blocks, and mismatched language labels are left for you to edit.

The workspace accepts up to 32 KiB per file and rejects oversized submissions instead of truncating them. Python uses Ruff for syntax, selected lint rules and mutation during iteration. Local Python checks also flag common patterns such as indexing one step too far, unguarded averages and extrema, fixed percentage denominators and inconsistent numeric lists across calls. These are review hints. Check the actual input contract before applying changes. JavaScript, JSX, TypeScript, TSX, Java, Go, Rust, C and C++ use Tree-sitter for syntax. JSON uses a strict parser. No uploaded code is executed. These checks cannot establish runtime correctness, resolve project dependencies or replace a compiler and test suite.

## Run locally

Use Node.js 22 or 24, npm and Python 3.12. From the repository root, start the API in one terminal.

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload
```

In a second terminal at the repository root, start the web app.

```bash
npm ci
npm run dev
```

Open [the workspace](http://localhost:3000) or [API docs](http://127.0.0.1:8000/docs). For a different API address set PYTHON_BACKEND_URL in the root .env.local and restart Next.js.

## Configure AI

Create a private `backend/.env` and restart the backend after editing. Keep provider keys out of the frontend, version control, logs and shared archives.

```dotenv
GROQ_API_KEY=
GROQ_MODEL=openai/gpt-oss-120b
SAMBANOVA_API_KEY=
SAMBANOVA_MODEL=gpt-oss-120b
AI_CONCURRENCY=2
AI_ENABLE_FALLBACK=true
AI_REQUEST_TIMEOUT=30
```

Groq handles analysis and verification first. SambaNova handles generation and chat first. This split follows the operation, so traffic and token counts can differ. Each backend process allows two in-flight calls per provider by default. A busy, unavailable or unconfigured provider can fall back to the other once. If the configured model is missing or retired, the provider can retry once with its documented default model above. A successful switch lasts until the process restarts. Set `AI_ENABLE_FALLBACK=false` to keep each task on its designated provider and model. Authentication and model failures put that provider on cooldown for five minutes. HTTP 429 pauses calls for the specified retry interval in seconds or one minute by default.

When AI review is unavailable, the issue list includes the provider error alongside the local checks. After correcting configuration or waiting for a quota reset, use **Retry review**.

## Troubleshoot Perfect Code

When the only remaining Python diagnostics are unused imports, Perfect Code asks Ruff to remove them using its safe F401 fixes. It runs local checks again and sends the cleaned revision for AI verification. Review the diff for imports with intentional side effects. The original file stays unchanged until you apply a revision.

Perfect Code checks complete model responses against the expected fields. Missing fields and truncated responses trigger the other provider when fallback is enabled. A candidate must pass local checks and AI review. The service can make one further repair attempt when those checks find defects. Both stages may use the same provider. This workflow uses inference and does not train model weights.

| Result | What to do |
| --- | --- |
| Local checks and AI review passed (`reviewed`) | Inspect the diff and run your tests. |
| Python syntax fixed locally (`syntax_only`) | AI was unavailable. Check the indentation and logic. Select **Retry AI review and fixes** to request a full review of the original source. |
| No revision (`failed`) | Read the reason in the workspace. For an access error, update the named key or model in `backend/.env` and restart the API. For a rate limit, wait for the indicated interval. |

When a rate limit interrupts Perfect Code and no other provider can finish that stage, the server can wait for a short cooldown (up to 35 seconds plus a one-second margin). It retries only the interrupted generation or verification step once. The full repair has a 135-second timeout. Access denials require checking credentials and permissions.

With fallback enabled, one working provider is enough. For example, set `GROQ_API_KEY` and `GROQ_MODEL=openai/gpt-oss-120b` and leave `SAMBANOVA_API_KEY` empty until a working key is available. Put each setting on its own line, without trailing backslashes. A Git pull does not update your private environment file.

If AI generation or verification is unavailable, the Python fallback starts from the original file. It can add missing colons, indent an isolated statement, and close a single-line numeric list assignment. It returns a change only if Python parsing and the configured Ruff checks pass. It never publishes unverified model output. Other languages still require AI for generation.

## Service checks

- GET /api/health reports API liveness, version and current Groq model for this process.
- GET /api/ready returns 200 if any AI key is nonblank and 503 otherwise. It does not check credentials, quotas or network access.
- GET /api/metrics reports host resource usage. Keep it internal.

## Check changes

Run `npm run typecheck` from the root. In the activated backend environment run `python -m pytest -q tests` from backend. Tests mock AI responses. Use `npm run build` and `npm start` to verify the production frontend.

## Deployment

The Compose files describe additional services including PostgreSQL, Redis and RQ. Set a unique random SECRET_KEY in backend/.env for production. Configure REDIS_URL for jobs and rate limiting. Read the [architecture and security review](docs/review.md) before exposing any service.
