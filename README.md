# CodeGuardian

CodeGuardian is a high-performance, AI-driven engineering suite designed for deep algorithmic analysis, security auditing, and code integrity management. It leverages a hybrid approach of static analysis concepts and large language model reasoning to help developers maintain zero technical debt.

## 🚀 Key Features

- **Code Integrity Analyzer**: Performs multi-dimensional audits including technical debt scoring, algorithmic complexity estimation, and quality issue identification.
- **Security Vulnerability Scanner**: Scans code for OWASP patterns, CWE-related vulnerabilities, and potential security misconfigurations.
- **AI Documentation Generator**: Instantly crafts professional JSDoc/TSDoc comments for complex functions and classes.
- **Intelligent Auto-Refactor**: Automatically rewrites code blocks to improve performance, security, and readability while maintaining functional parity.
- **Automated Test Generation**: Produces comprehensive unit tests (Jest/Vitest compatible) with edge case coverage.
- **Logic Walkthroughs**: Provides step-by-step educational explanations of code execution flow.
- **Interactive Guardian Chat**: A persistent AI architect available to answer specific technical questions about your code snippets.
- **Analysis History & Persistence**: Saves every analysis report to Firebase, allowing you to track quality improvements over time.
- **Git Commit Simulator**: A mock pre-commit hook that demonstrates how automated quality gates can protect your repository.

## 🛠️ Technology Stack

- **Framework**: [Next.js 15 (App Router)](https://nextjs.org/)
- **UI & Styling**: [React 19](https://react.dev/), [Tailwind CSS](https://tailwindcss.com/), and [Shadcn UI](https://ui.shadcn.com/)
- **AI Inference**: [Groq SDK](https://groq.com/) using the **Llama 3.1 8B** (`llama-3.1-8b-instant`) model.
- **Backend Services**: [Firebase Firestore](https://firebase.google.com/docs/firestore) for real-time data and [Firebase Auth](https://firebase.google.com/docs/auth) for secure, anonymous user sessions.
- **Data Visualization**: [Recharts](https://recharts.org/) for debt score analytics.
- **Icons**: [Lucide React](https://lucide.dev/)
- **Language**: [TypeScript](https://www.typescriptlang.org/)

## 🛠️ Getting Started

1. Paste your source code into the **Analyzer** workspace.
2. Select your language and run the **Guardian Scan**.
3. Explore the multi-tab report for deep insights, refactoring options, and generated tests.
4. View your progress in the **History** dashboard.

## 🏢 Enterprise Deployment

CodeGuardian is fully containerized and production-ready for enterprise environments. It uses a Next.js 15 frontend and a FastAPI (Python) backend backed by PostgreSQL, Redis, and RQ workers.

### Prerequisites
- Docker and Docker Compose
- API Keys for AI models (Groq, Together AI, OpenRouter)

### Deploying with Docker Compose

1. Clone the repository
2. Create `.env` files for both frontend and backend based on `.env.example`
3. Run the enterprise production stack:

```bash
docker-compose -f docker-compose.prod.yml up -d --build
```

This will spin up:
- **Frontend**: Port 3000
- **Backend API**: Port 8000 (Available at `/api`)
- **PostgreSQL Database**: Port 5432
- **Redis Cache**: Port 6379
- **RQ Worker**: Background task processor

### Observability
- **Health Check**: `/api/health`
- **Metrics**: `/api/metrics` (CPU, Memory, Disk usage)
- **OpenAPI Docs**: `/docs` or `/redoc` on the backend server (Port 8000)
