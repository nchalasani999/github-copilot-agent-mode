# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

Implementation order follows the dependency direction: enforce model invariants and seed fixtures first, implement service behavior behind the existing routes, then render the API contracts in the React routes.

- Presentation tier decision: Keep API URL construction in the shared client; each route loads its own typed response and renders loading, error, empty, and success states through a shared capability card.
- Logic tier decision: Keep request validation and business rules in the service layer. Return deliberate 4xx errors for invalid references and unknown users rather than exposing Mongoose cast errors.
- Data tier decision: Require meaningful user, team, activity, and workout fields in Mongoose; default team membership to an empty array. Seed stable demo records with upserts and never clear unrelated data.
- Activity tracking approach: Accept existing `userId` and `teamId` references, require a non-empty type and positive whole minutes, calculate points from minutes, and timestamp each created activity.
- Team management approach: Require a name and mascot, validate any supplied member IDs, and preserve the members array on reads.
- Leaderboard approach: Sum activity points by team, include teams with no activity at zero points, sort highest-first with a stable name tie-break, and assign 1-based ranks.
- Workout suggestions approach: Match the user by normalized email, prefer a focus from recent activity and then the user's fitness goal, return matching workouts with an explanatory reason, and return 404 for an unknown email.

## Test plan

The initial baseline was intentionally red: backend `npm test` reported 8 failed and 1 passed tests (missing model validation and unfinished activity/team/leaderboard/suggestion behavior); frontend `npm test` reported 15 failed tests (route components still showed the implementation-pending stub). No local `mongod` process was running; the backend integration tests use `mongodb-memory-server`.

- `npm run test:data --prefix octofit-tracker/backend` checks model validation and idempotent, non-destructive seed behavior.
- `npm run test:api --prefix octofit-tracker/backend` checks API status codes, input/reference validation, persistence, ranking, and per-user suggestions.
- `npm test --prefix octofit-tracker/frontend` checks API-backed rendering and each route's loading, empty, and accessible error states.
- `npm run build --prefix octofit-tracker/backend` type-checks the Express and Mongoose implementation.
- `npm run build --prefix octofit-tracker/frontend` type-checks and bundles the React application.
