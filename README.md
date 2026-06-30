# AutoSprint

AutoSprint is an AI-first productivity workspace for turning messy commitments into structured tasks, sprint plans, and habit-based momentum. It combines a React dashboard with an Express backend that can parse natural-language tasks, build sprint plans, and generate contextual nudges.

## What this project does

- Capture tasks from text or voice-style input
- Convert them into intelligent sprint plans and micro-actions
- Track habits and streaks
- Surface urgent deadlines and progress metrics
- Support multi-user profiles through local workspace selection
- Run in both development and production modes

## Architecture

- Frontend: React + Vite + TypeScript
- Backend: Express + TypeScript
- AI integration: Google Gemini via the server-side SDK
- Data layer: JSON store per profile in the local data directory

## Project structure

- [server.ts](server.ts) — Express API, persistence, AI orchestration
- [src/App.tsx](src/App.tsx) — main dashboard and profile management
- [src/components](src/components) — task ingestion, sprint planner, dashboard, habits, nudges
- [src/lib/api.ts](src/lib/api.ts) — shared API wrapper with profile-aware headers
- [data](data) — seed and runtime JSON files for each profile

## Local development

### Prerequisites

- Node.js 20+
- npm
- A Google Gemini API key

### Setup

1. Install dependencies
   ```bash
   npm install
   ```
2. Copy the environment example and add your key
   ```bash
   copy .env.example .env
   ```
3. Edit [.env](.env) and set your Gemini API key
4. Start the app
   ```bash
   npm run dev
   ```
5. Open the local app at http://localhost:3000

## Production build

```bash
npm run build
npm run start
```

## Deployment options

This repo is prepared for container-based deployment and Render.

### Render

1. Create a new Web Service on Render
2. Connect this repository
3. Use the following build and start commands:
   - Build: `npm install && npm run build`
   - Start: `npm run start`
4. Add the environment variable `GEMINI_API_KEY`

### Docker

```bash
docker build -t autosprint .
docker run -p 3000:3000 --env-file .env autosprint
```

## API highlights

- GET /api/health — service health check
- GET /api/tasks — list tasks
- POST /api/tasks — create a task
- POST /api/tasks/parse — parse natural-language input
- POST /api/sprints/plan — create a sprint plan
- GET /api/stats — dashboard statistics

## Notes

- The app uses per-profile JSON stores, so each profile keeps its own task history.
- If no Gemini API key is present, the app falls back to simulated AI responses so the experience remains usable.
