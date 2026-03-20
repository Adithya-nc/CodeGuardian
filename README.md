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
