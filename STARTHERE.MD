# STARTHERE — CoderColossusussy Handoff Guide

P6) Running, Linting, Type Safety
- Start dev: npm run dev
- Build: npm run build (✅ Currently passing with 0 errors)
- Lint: npm run lint
- Typecheck: npm run typecheck
- CI enforces lint/typecheck/build. Don't push failing code.

**Recent Build Fix (2025-10-17):**
- Fixed 35 TypeScript errors across 4 files
- JWT token generation type errors resolved
- Prisma JsonValue type casting fixed
- Tournament user relation queries refactored
- ChallengeGrader refactored to use Simulator public APIs
- See PHASE5_BUILD_FIX.md for detailed documentation: give you a fast, accurate ramp to resume development, ship Phases 5–6, and keep docs in sync.

1) TL;DR Setup (10–15 min)
- Requirements: Node >=18, npm >=9, Docker (Postgres+Redis via compose), Git.
- Install deps: npm install
- Generate Prisma client: npm run db:generate
- Apply DB schema locally: npm run db:migrate
- Start everything: npm run dev (runs frontend and backend concurrently)
- Optional DB UI: npm run db:studio

2) Monorepo Layout
- apps/frontend — Next.js 14, App Router, Tailwind, React 18
- apps/backend — Express + Socket.IO + Prisma
- packages/simulator — 8-bit CPU, assembler, simulator orchestrator (TypeScript)
- docs — System docs (architecture, events, CRT/UI, collaboration/session mgmt, phase summaries)
- devplan.md — Source of truth for phases, status, and progress updates

3) Current Status (Phases 1–7)
- Phase 1: Foundation ✅ (stack, CI/CD, Docker, Prisma base)
- Phase 2: Simulator ✅ (CPU, ISA, assembler, memory bus)
- Phase 3: CRT/UI ✅ (60 FPS display + debug panels + loader)
- Phase 4: Collaboration ✅ (Socket.IO sessions, presence, recording, snapshots)
- Phase 5: Challenge & Tournament ✅ Backend 100% | 🚧 Frontend 75% (auto-grader, brackets, ELO)
- Phase 6: Profiles, Leaderboards & Social ✅ **COMPLETE** (real ELO/XP, follow system, search, leaderboard selectors)
- Phase 7: Testing & QA 🚧 **IN PROGRESS** (automated tests, performance, security, cross-browser)
- **Build Status:** ✅ PASSING (0 TypeScript errors)
- See: docs/COLLAB_SYSTEM.md, docs/SESSION_MANAGEMENT.md, PHASE4_SUMMARY.md, PHASE5_SUMMARY.md, PHASE5_BUILD_FIX.md, PHASE6_COMPLETE.md

4) Phase 5–6 Overview
- Phase 5: Challenge & Tournament System (✅ Backend Complete, 🚧 Frontend Partial)
  - Challenge Engine: JSON challenge defs (inputs/expected), auto-grader, scoring, metrics
  - Tournament System: single/double elimination, async match runner, real-time bracket via Socket.IO
  - Backend: Prisma models (Challenge, ChallengeSubmission, Tournament, TournamentChallenge, LeaderboardEntry)
  - API: challenge CRUD, submission, tournament create/register/start/results
  - Frontend: ChallengeList, ChallengeDetail, Submission UI, TournamentBracket, ResultsPanel
  - Docs: CHALLENGE_SYSTEM.md, TOURNAMENTS.md, PHASE5_SUMMARY.md
- Phase 6: Profile, Leaderboards, Social (✅ **100% COMPLETE**)
  - ✅ Backend: Profile API with real ELO/XP data integration
  - ✅ Backend: Leaderboard APIs (global, per-challenge, per-tournament)
  - ✅ Backend: Follow/unfollow endpoints (POST/DELETE /api/users/:userId/follow)
  - ✅ Backend: User search endpoint (GET /api/users/search)
  - ✅ Frontend: Profile page with tabbed interface and real competitive stats
  - ✅ Frontend: Leaderboards page with global ELO rankings
  - ✅ Frontend: ChallengeSelector and TournamentSelector components
  - ✅ Frontend: FollowButton, ActivityFeed, UserSearch components
  - ✅ Database: Added elo and totalXP fields to User model
  - ✅ Real ELO/XP data (migration complete)
  - Docs: PHASE6_COMPLETE.md
- Phase 7: Testing & Quality Assurance (🚧 **IN PROGRESS**)
  - 🚧 Automated testing (unit, integration, E2E, component tests - target 70%+ coverage)
  - 🚧 Performance testing (load tests, Socket.IO stress tests, bundle optimization, Lighthouse audits)
  - 🚧 Manual QA (cross-browser, mobile responsiveness, accessibility WCAG 2.1 AA, security audit)
  - 🚧 Database testing (seed data generation, migration safety, query profiling, backup/restore)
  - Tools: Jest, React Testing Library, Playwright, Artillery, k6, Lighthouse CI
  - Docs: PHASE7_PLAN.md (to be created)

5) Database & Prisma
- Primary schema: apps/backend/prisma/schema.prisma (users, sessions, challenges, tournaments, achievements, etc.)
- Commands:
  - Generate client: npm run db:generate
  - Dev migrate: npm run db:migrate
  - Studio: npm run db:studio
- Additions for Phase 6 (profiles/badges/notifications) should extend schema.prisma. Keep model comments and indexes consistent. After edits, run migrate + generate.

6) Running, Linting, Type Safety
- Start dev: npm run dev
- Build: npm run build
- Lint: npm run lint
- Typecheck: npm run typecheck
- CI enforces lint/typecheck/build. Don’t push failing code.

7) API Surfaces (Where to Add/Check)
- Backend service style: Express routers under apps/backend/src/routes
- Socket.IO: session + collaboration events already implemented; extend with challenge/tournament progress channels (e.g., challenge:graded, tournament:update)
- Docs: docs/API.md and docs/SOCKET_EVENTS.md for patterns; mirror structure when adding new endpoints/events

8) Frontend Integration Guidelines
- Use Server Components where possible; keep live/real-time UI as Client Components
- State from sockets: React context providers (see CollaborativeSessionProvider)
- Performance: preserve 60 FPS in Simulator/Bracket UIs; batch state updates; memoize heavy renders

9) What To Build Next (Concrete Checklist)
A. Phase 5 — Challenge System
- Backend
  - Challenge definitions (JSON) format
  - Auto-grader service: assemble -> simulate -> compare expected -> score (cycles, time, memory)
  - Endpoints: list/get/create/update/delete, submit, user submissions, challenge leaderboard
  - Background jobs (optional): queue grading for heavy loads
- Frontend
  - ChallengeList with filters/pagination
  - ChallengeDetail with problem text, I/O spec (hide expected), submission form
  - ResultsPanel: pass/fail per test, perf metrics
  - Real-time grading status via sockets (optional)
- Docs
  - CHALLENGE_SYSTEM.md: definition schema, grading flow, scoring
  - PHASE5_SUMMARY.md: metrics (LOC, endpoints, components, perf)

B. Phase 5 — Tournament System
- Backend
  - Bracket generator (single/double elim), bye handling
  - Match runner: orchestrate per-match evaluation (e.g., run both submissions on shared tasks or head-to-head criteria)
  - Socket.IO: live bracket updates, match state
  - Endpoints: create/register/start, details (with bracket), leaderboard
- Frontend
  - TournamentBracket (SVG) with live updates
  - Registration UI + standings
- Docs
  - TOURNAMENTS.md: schemas, flows, visuals, real-time updates

C. Phase 6 — Profile, Leaderboards, Social
- Backend
  - UserProfile model (displayName, bio, XP, ELO, counters)
  - Leaderboards (global/per-challenge/per-tournament) queries + pagination
  - Social graph: follow/unfollow, notifications, activity feed
  - ELO + XP services: ranking formula, decay
- Frontend
  - Profile page + edit modal; Achievement/Badge grid
  - LeaderboardPanel with filters and pagination
  - NotificationCenter; ActivityFeed; Follow buttons
- Docs
  - LEADERBOARD_SOCIAL.md; PHASE6_SUMMARY.md

10) Data Contracts (Drafts)
- Challenge JSON
  {
    id: string,
    title: string,
    description: string,
    difficulty: 'BEGINNER'|'EASY'|'MEDIUM'|'HARD'|'EXPERT',
    category: string,
    testCases: Array<{ id: string, input: { registers?, memory?, stack? }, expected: { registers?, memory?, flags?, output? }, description? }>,
    constraints?: { maxCycles?: number, timeoutMs?: number, maxMemoryUsage?: number },
    points: number,
    published: boolean
  }
- Submission result
  {
    status: 'PENDING'|'RUNNING'|'ACCEPTED'|'WRONG_ANSWER'|'TIME_LIMIT'|'MEMORY_LIMIT'|'RUNTIME_ERROR'|'COMPILATION_ERROR',
    score: number,
    executionTime: number,
    memoryUsed: number,
    testResults: Array<{ testCaseId: string, passed: boolean, cyclesUsed: number, executionTime: number, memoryUsed: number, error?: string }>
  }
- Tournament bracket (high level)
  {
    type: 'SINGLE_ELIMINATION'|'DOUBLE_ELIMINATION',
    matches: Array<{ id: string, round: number, bracket: 'winners'|'losers'|'finals', matchNumber: number, participant1?, participant2?, winner?, status: 'pending'|'in_progress'|'completed', nextMatchId?, loserNextMatchId? }>
  }

11) Acceptance Criteria (Phase 5–6)
- Challenge run: assemble-then-simulate; pass/fail + perf metrics; persisted results; leaderboard populated
- Bracket UI: renders for non-power-of-2 participants (bye handling) and live updates via sockets
- Leaderboards: global + per-challenge + per-tournament with pagination; ties handled predictably
- Profiles/Social: editable profile; follow/unfollow; notification delivery (persisted); basic activity feed
- Performance: UI remains 60 FPS; socket updates batched; server-side batch intervals <=50ms where appropriate
- Type safety: TS strict across backend/frontend; Prisma types used for DB IO

12) Env & Secrets
- DATABASE_URL (PostgreSQL)
- REDIS_URL (sessions/queues if used)
- JWT_SECRET (auth)
- NEXT_PUBLIC_SOCKET_URL / BACKEND_SOCKET_PATH (if split origins)
- Never echo secrets to logs; use env and secret managers in CI

13) Testing Guidance
- Unit: simulator ops, grading logic, ELO/XP math
- Integration: challenge submission → grading → DB write; tournament start → bracket generation → live update
- UI: basic render tests + socket-driven updates mocked
- Add e2e later (playwright/cypress) for full simulator + submission loop

14) Docs You Must Update as You Work
- devplan.md —
  - Mark Phase 5 and 6 items with ✅ as you complete
  - Add PROGRESS_UPDATE sections with timestamps
- New docs —
  - CHALLENGE_SYSTEM.md (Phase 5)
  - TOURNAMENTS.md (Phase 5)
  - LEADERBOARD_SOCIAL.md (Phase 6)
  - PHASE5_SUMMARY.md, PHASE6_SUMMARY.md (Deliverables → Metrics → Files Created → Documentation → Next Steps)

15) Common Pitfalls
- Don’t expose expected outputs of test cases to clients; only inputs/metadata
- Batch socket messages; avoid spamming the UI with granular updates
- Keep Prisma migrations tidy; never edit past migrations, add new ones
- Maintain strict TS; prefer inferred Prisma types

16) Useful References
- docs/ARCHITECTURE.md, docs/API.md, docs/SOCKET_EVENTS.md
- docs/CRT_DISPLAY.md, docs/UI_COMPONENTS.md
- docs/COLLAB_SYSTEM.md, docs/SESSION_MANAGEMENT.md
- PHASE1_SUMMARY.md, PHASE3_SUMMARY.md, PHASE4_SUMMARY.md

17) Working Style
- Small PRs; each PR updates devplan.md with progress markers
- Always run: npm run lint && npm run typecheck before pushing
- Add screenshots/gifs to phase summaries for UI work

Questions or blockers? Capture them at top of devplan.md under a new “Blockers” subsection and propose resolution steps.
