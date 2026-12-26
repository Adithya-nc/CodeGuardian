# CodeGuardian

CodeGuardian reviews one source file at a time. It combines local diagnostics with model suggestions, then checks proposed fixes before you compare or apply them. Only submit code you can share with the configured providers.

## Review a file

1. Drop a UTF-8 file into the workspace or paste code and choose the language. The sample starts with illustrative findings. Editing clears the current report.
2. Select **Analyze code** or press Ctrl/⌘ + Enter. Filter by severity and select a finding to jump to its line.
3. Choose **Generate fixed code**. Inspect **Show changes**, then copy, download or apply the result. Run your own project tests before merging.
4. Generate tests or Markdown documentation from the editor. Check test imports against your project structure. Bookmarking saves the source and report in this browser. Delete saved reviews on shared computers.

The workspace accepts up to 32 KiB per file and rejects oversized submissions instead of truncating them. Python uses Ruff for syntax and selected lint rules. JavaScript, JSX, TypeScript, TSX, Java, Go, Rust, C and C++ use Tree-sitter for syntax. JSON uses a strict parser. No uploaded code is executed. These checks cannot establish runtime correctness, resolve project dependencies or replace a compiler and test suite.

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

Groq handles analysis and verification first. SambaNova handles generation and chat first. This split follows the operation, so traffic and token counts can differ. Each backend process allows two in-flight calls per provider by default. A busy, unavailable or unconfigured provider can fall back to the other once. Disable fallback to keep each task on its designated provider. Authentication and model failures put that provider on cooldown for five minutes. HTTP 429 pauses calls for the specified retry interval in seconds or one minute by default.

If AI review fails, the workspace explicitly shows local results only. Correction requires successful local checks and a second model review. A failed check can trigger one repair attempt. If verification fails, the service withholds the revision. A fallback may route both stages to the same model. This workflow uses inference and does not train model weights.

- GET /api/health reports API liveness, version and configured Groq model.
- GET /api/ready returns 200 if any AI key is nonblank and 503 otherwise. It does not check credentials, quotas or network access.
- GET /api/metrics reports host resource usage. Keep it internal.

## Check changes

Run `npm run typecheck` from the root. In the activated backend environment run `python -m pytest -q tests` from backend. Tests mock AI responses. Use `npm run build` and `npm start` to verify the production frontend.

## Deployment

The Compose files describe additional services including PostgreSQL, Redis and RQ. Set a unique random SECRET_KEY in backend/.env for production. Configure REDIS_URL for jobs and rate limiting. Read the [architecture and security review](docs/review.md) before exposing any service.
