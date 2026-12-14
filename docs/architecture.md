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

- Presentation tier decision: Build route-level React views in `octofit-tracker/frontend/src` that use the shared API client in `src/api/client.ts`. Each capability will expose accessible loading, empty, success, and error states, and keep fetching and rendering concerns separated from the API transport helper.
- Logic tier decision: Keep Express routes under `/api/` focused on request/response handling and put validation and cross-record behavior in explicit TypeScript service functions. Validate before database writes and return deliberate 4xx responses for bad input or missing references.
- Data tier decision: Define required fields and defaults in the Mongoose schemas. Use stable demo upserts and reconcile demo team membership without clearing unrelated application data. Keep MongoDB on port `27017` and use the shared database configuration.
- Activity tracking approach: Validate `userId`, `teamId`, `type`, and `minutes`; return a 4xx response for malformed IDs or references that do not exist. Create activities with the submitted user/team/type/minutes, computed points, and a creation timestamp, then expose list and create responses in the API contract shape.
- Team management approach: Require a team name and mascot while defaulting members to an empty array. Create teams through a service and expose the submitted name, mascot, and member IDs in both create and list responses.
- Leaderboard approach: Aggregate `Activity.points` by team, include team names, sort totals highest first, and assign a 1-based rank in the returned array.
- Workout suggestions approach: Resolve the seeded or existing user by email. Choose the first workout by matching the user's fitness goal or recent activity type, then include a reason explaining the match. Return a 4xx response when no user is found.

## Test plan

- Data tier: `npm run test:data --prefix octofit-tracker/backend`
  - Verifies Mongoose validation, stable/idempotent seeding, team membership reconciliation, and preservation of unrelated records. Failures indicate missing or incorrect model requirements, defaults, or seed behavior.
- API tier: `npm run test:api --prefix octofit-tracker/backend`
  - Verifies activity, team, leaderboard, and workout contracts with an in-memory MongoDB. Failures indicate missing routes/services, incorrect validation status, aggregation, response shape, or workout matching.
- Presentation tier: `npm test --prefix octofit-tracker/frontend`
  - Verifies route rendering plus loading, empty, success, and accessible error states. Failures indicate missing views, API calls, data rendering, or state handling.
- Backend build: `npm run build --prefix octofit-tracker/backend`
  - Confirms backend TypeScript compilation. Failure means an implementation or type contract does not compile.
- Frontend build: `npm run build --prefix octofit-tracker/frontend`
  - Confirms frontend TypeScript compilation and Vite production bundling. Failure means a component, API client, or build configuration issue.

Run the data contract before the API contract, then the frontend contract, and finish with both builds. This sequence isolates failures from the data layer upward and prevents presentation work from masking incomplete API behavior.
