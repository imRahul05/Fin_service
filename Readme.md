# FinSage AI - Personal Finance Assistant



**Live Demo:** [https://finsage-ai.vercel.app/](https://finsage-ai.vercel.app/)

## Overview

FinSage AI is a comprehensive personal finance management application powered by AI that helps users track their income, expenses, investments, and loans. It provides personalized financial advice, spending analysis, and scenario planning to make informed financial decisions.

## Features

### 1. Dashboard
- Overview of financial health with key metrics
- Monthly income and expense distribution
- Investment allocation visualization
- Personalized AI-powered financial advice

### 2. Financial Input
- Track multiple income sources
- Monitor fixed and variable expenses
- Manage investments across various asset classes
- Keep track of different types of loans

### 3. AI Financial Advisor
- Get personalized financial advice based on your financial profile
- Analyze spending patterns and receive optimization suggestions
- Ask custom financial questions and receive AI-powered answers
- Simulate "what-if" scenarios for career changes, investment strategies, and major purchases
- Analyze past financial decisions to learn and improve future choices

### 4. Analytics
- Detailed breakdown of income sources and expense categories
- Financial health indicators including savings rate and debt-to-income ratio
- Transaction history analysis
- Monthly spending trends

### 5. Scenario Planning
- Career change impact simulation
- Investment strategy comparison
- Major purchase affordability analysis

### 6. User Profile
- Manage personal information
- Set financial preferences and goals
- Track your financial progress

## Technologies Used

- **Frontend**: React 19, Vite 8, Tailwind CSS 4, Radix UI primitives, Geist fonts
- **Backend**: Firebase (Authentication, Firestore, Storage)
- **AI Integration**: Google Gemini AI (via Generative AI API)
- **Charting**: Chart.js, react-chartjs-2
- **Routing**: React Router 8
- **Styling**: Tailwind CSS with design tokens (see fin_service/DESIGN.md)
- **Deployment**: Vercel

## Project Structure

```
fin_service/
├── src/
│   ├── components/     # UI components
│   │   ├── aiadvisor/  # AI advisor components
│   │   ├── analytics/  # Analytics page components
│   │   ├── auth/       # Authentication components
│   │   ├── common/     # Common UI elements
│   │   ├── dashboard/  # Dashboard components
│   │   ├── finances/   # Financial input components
│   │   ├── scenarios/  # Scenario planning components
│   │   └── ui/         # Core UI components
│   ├── context/        # React context providers
│   ├── firebase/       # Firebase configuration
│   ├── hooks/          # Custom React hooks
│   ├── lib/            # Utility libraries
│   ├── pages/          # Main application pages
│   ├── services/       # AI and other service integrations
│   └── utils/          # Utility functions
```

## Key AI Features

- **Financial Health Analysis**: Get an AI assessment of your current financial situation
- **Spending Pattern Recognition**: Identify areas where you might be overspending
- **Custom Financial Q&A**: Ask specific questions about your finances
- **Scenario Simulation**: See the potential outcomes of different financial decisions
- **Investment Recommendations**: Receive personalized investment advice based on your risk profile
- **Expense Optimization**: Find opportunities to reduce expenses and increase savings

## Getting Started

### Prerequisites

- Node.js 24 or later
- A Firebase project with **Email/Password** and **Anonymous** sign-in enabled (guests use anonymous sessions)
- A Gemini API key, set on the server only

### Run locally

```bash
cd fin_service
npm install
cp .env.example .env.local   # fill in the Firebase values
npm run dev
```

`npm run dev` also serves `/api/generate`, so the AI features work without `vercel dev`. To work without a Gemini key, set `AI_MOCK=true` in `.env.local` to get canned answers. To work without a Firebase project, run the Auth emulator and set `VITE_FIREBASE_AUTH_EMULATOR` and `FIREBASE_AUTH_EMULATOR_HOST` (see `.env.example`).

```bash
npm run lint
npm test        # API security tests and tax maths
npm run build
```

## Deployment (Vercel)

1. Set the Firebase `VITE_*` variables (these are public by design).
2. Set `GEMINI_API_KEY` **without** a `VITE_` prefix. Anything prefixed `VITE_` is bundled into the browser.
3. Set `FIREBASE_SERVICE_ACCOUNT` (the service account JSON on one line) so the daily AI quota is shared across server instances. Without it the quota is kept per instance only.
4. Deploy the Firestore rules: `firebase deploy --only firestore:rules` (from `fin_service/firestore.rules`).

## How the AI endpoint is protected

`POST /api/generate` only runs named tasks (`advice`, `scenario`, `spending`, `backward`, `question`, `tax`, `receipt`). The prompt, model and token budget live on the server. Every call needs a valid Firebase ID token, passes an origin check, a per-minute limit per user and per IP, input validation and a body size cap, and counts towards a daily quota (60 a day for accounts, 10 for guests, by default). Upstream errors are logged on the server and never sent to the browser.

The UI design rules are in [fin_service/DESIGN.md](fin_service/DESIGN.md).

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Acknowledgments

- [React](https://reactjs.org/)
- [Vite](https://vitejs.dev/)
- [Firebase](https://firebase.google.com/)
- [Google Generative AI](https://ai.google.dev/)
- [Tailwind CSS](https://tailwindcss.com/)
- [Radix UI](https://www.radix-ui.com/)
- [Chart.js](https://www.chartjs.org/)
- [Vercel](https://vercel.com/)
