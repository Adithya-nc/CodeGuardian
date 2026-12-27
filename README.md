# CodeGuardian

CodeGuardian reviews one source file at a time. It combines local diagnostics with model suggestions, then checks proposed fixes before you compare or apply them. Use **Quick scan** for a server-side check without an AI key. Only use AI features on code you can share with the configured providers.

## Review a file

Open the dashboard at `/` or `/dashboard`, go straight to the editor at `/analyzer`, or open saved submissions at `/history`.

1. Choose **New analysis**. Drop a UTF-8 file into the workspace or paste code and choose the language.
2. Choose **Quick scan** for local diagnostics on the CodeGuardian server. It uses no AI quota. Choose **Analyze code** or press Ctrl/⌘ + Enter in the editor for model-assisted review and estimated quality scores. **Run security check** requests a separate AI assessment.
3. Search by message or rule, such as `F401`, or use `#49` to match line 49. Combine a search with a severity filter. Expand a finding to jump to its source. Editing clears the report.
4. After a Python quick scan, **Preview cleanup** appears when a limited edit passes rechecking. For broader changes, select **Perfect Code**. Review the diff and the **Local findings** counts. **View remaining** lists findings at their new line numbers.
5. Download the revised file or a unified **Patch**, or choose **Use in editor**. **Undo changes** restores the previous source, report and preview until you edit, replace the file, apply another revision or reload. Run your project tests before merging.
6. Use the sidebar to generate tests or Markdown documentation. **History** keeps the results with the submitted source. Use the bookmark button to make a version easy to filter.

## History and dashboard

- Each nonempty paste saves the resulting editor contents as a new version, even if the code is identical or has never been analyzed. A partial paste also records the inserted fragment. Uploads and applied revisions get separate entries. If you type changes, run a check to save the edited version.
- **History** searches filenames, source, language and current findings. Filter by language or status. Click a row to reopen it. Expand **Entry details** for the exact source, recorded checks, generation results and errors. Select two checkboxes in order to compare the first version against the second. Export one entry or all filtered results as JSON.
- **Dashboard** starts with pasted code across all time. Switch to uploads or all sources, or limit the date range. The graph plots individual values and the running average in submission order. Scores use each entry's latest scored AI review. A repeat review updates that entry. Drafts and Quick Scans contribute no score. Issue averages use each entry's latest completed review, including Quick Scans. Quality averages use only available values for each dimension. Example reports are excluded.

**Storage and privacy.** Saving a paste uses this browser's IndexedDB without contacting an AI provider. Existing browser bookmarks migrate automatically. Anyone with access to the browser profile may be able to read saved source and results. Avoid pasting secrets. Use **Entry details → Delete** to remove a version. Clearing site data or losing browser storage can erase history. JSON exports contain source and should be protected. The earlier Firebase archive remains at `/history/archive`.

## Check coverage

Quick scan and cleanup send the source to your CodeGuardian backend. They skip AI providers. The counts compare the same local checks on both versions and exclude AI-only findings. Zero means those checks found nothing. It does not guarantee correct behavior.

Patches target a single filename in the current directory and use the editor’s normalized line endings. Filenames outside letters, digits, dots, hyphens and underscores are sanitized. Verify the filename and run `git apply --check filename.py.patch` before `git apply filename.py.patch`.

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

Perfect Code checks complete model responses against the expected fields. Missing fields and truncated responses trigger the other provider when fallback is enabled. AI-generated candidates must pass parser and lint checks and a separate AI review. Advisory patterns can remain visible for manual inspection. The service can make one further repair attempt when those checks find defects. Both stages may use the same provider. This workflow uses inference and does not train model weights.

| Result | What to do |
| --- | --- |
| Python cleanup preview (`cleanup`) | Quick scan can suggest unused import removal or limited syntax repairs without AI. Check remaining findings, indentation and import side effects. |
| Syntax checks and AI review passed (`reviewed`) | Inspect the diff and run your tests. |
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

For a browser regression test with simulated AI responses, install Playwright in a separate Python environment (`python -m pip install playwright` and `python -m playwright install chromium`). With the frontend running, execute `python tests/history_smoke.py` from the project root. The test uses a fresh browser context and leaves your history untouched.

## Deployment

The Compose files describe additional services including PostgreSQL, Redis and RQ. Set a unique random SECRET_KEY in backend/.env for production. Configure REDIS_URL for jobs and rate limiting. Read the [architecture and security review](docs/review.md) before exposing any service.
