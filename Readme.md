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
- **Backend**: Neon Managed Auth, Postgres, Functions, and Realtime
- **AI Integration**: NVIDIA NIM through the Vercel AI SDK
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
│   ├── config/         # Neon service configuration
│   ├── context/        # React context providers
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
- A Neon project with Auth, Postgres, Realtime, Functions, and the private `uploads` bucket enabled
- Neon CLI and Node.js 24
- An NVIDIA NIM API key and model ID to enable AI generation

### Run locally

```bash
cd fin_service
npm install
neon env pull
npm run dev
```

Set the public Vite variables from the checked-out Neon branch in `.env` or `.env.local`:

```dotenv
VITE_NEON_AUTH_URL=${NEON_AUTH_BASE_URL}
VITE_NEON_API_URL=https://${NEON_BRANCH_ID}-finapi${NEON_FUNCTION_HOST_SUFFIX}
VITE_NEON_REALTIME_URL=${NEON_REALTIME_URL}
VITE_GOOGLE_OAUTH_ENABLED=true
```

Google sign-in uses Neon Auth directly and is enabled when the branch has a Google provider configured. Set `VITE_GOOGLE_OAUTH_ENABLED=false` to hide the button. Neon’s shared Google credentials are for development only; configure your own Google OAuth app in Neon Auth before using Google sign-in with production users.

The Neon Function runs separately from Vite. Deploy it and apply the database schema with:

```bash
neon deploy --env .env       # use .env.local if that is where Neon pulled its values
npm run db:migrate           # uses DATABASE_URL_UNPOOLED
npm run neon:smoke           # checks Function, Postgres, CORS, and temporary S3 upload/download/delete
```

AI generation returns a clear `ai_unconfigured` response until `NVIDIA_API_KEY` and `NVIDIA_MODEL_ID` are set in the env file passed to `neon deploy`. The model ID is intentionally not hardcoded. Receipt images are sent transiently to the Function and are not retained in Object Storage.

The demo personas remain browser-local. When a guest creates an account, their local sandbox can be copied into that new Neon account. Existing Firebase accounts, Firestore data, and passwords are not imported or modified; users need to create a new Neon account.

```bash
npm run lint
npm test        # API security tests and tax maths
npm run build
```

## Deployment (Vercel)

1. Set `VITE_NEON_AUTH_URL`, `VITE_NEON_API_URL`, and `VITE_NEON_REALTIME_URL` for the production Neon branch.
2. Google sign-in is shown when a Google provider is configured in Neon Auth. The Neon shared provider is development-only; configure your own Google OAuth credentials before production use.
3. Configure `https://finsage-ai.vercel.app` as a trusted Neon Auth domain, a Realtime allowed origin, and a Function `ALLOWED_ORIGINS` entry. Local development uses `http://localhost:5173`.
4. Configure `NVIDIA_API_KEY` and the model ID you provide in the Neon Function environment, then run `neon deploy --env <env-file>`.
5. For password-reset email delivery to production users, configure custom SMTP in Neon Auth.

Only public Neon service URLs belong in Vercel’s `VITE_*` variables. NVIDIA credentials belong in the Neon Function environment, never in the browser or Vercel client bundle. Add each Vercel preview origin to Auth, Realtime, and Function CORS before using preview deployments.

## How the Neon API is protected

The `finapi` Function verifies Neon Auth JWTs against the branch JWKS before accessing private user data. Finance, preference, and sealed Realtime queries are scoped to the verified subject; no client-supplied user ID is trusted. The API validates input, enforces an origin allowlist and request-body cap, and keeps AI burst/daily quotas in Postgres so limits work across Function instances. AI requests run only named tasks (`advice`, `scenario`, `spending`, `backward`, `question`, `tax`, `receipt`); prompts, model selection, and output limits remain server-side.

The UI design rules are in [fin_service/DESIGN.md](fin_service/DESIGN.md).

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Acknowledgments

- [React](https://reactjs.org/)
- [Vite](https://vitejs.dev/)
- [Neon](https://neon.com/)
- [Vercel AI SDK](https://ai-sdk.dev/)
- [NVIDIA NIM](https://build.nvidia.com/)
- [Tailwind CSS](https://tailwindcss.com/)
- [Radix UI](https://www.radix-ui.com/)
- [Chart.js](https://www.chartjs.org/)
- [Vercel](https://vercel.com/)
