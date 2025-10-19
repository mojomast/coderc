# CoderColossusussy Architecture

## System Overview

CoderColossusussy is built as a modern **monorepo** containing a Next.js frontend and Express backend, orchestrated via Docker Compose for local development and deployed as separate services in production.

```
┌─────────────────────────────────────────────────────────────┐
│                         Client Layer                         │
│  ┌─────────────────────────────────────────────────────┐   │
│  │           Next.js 14 Frontend (React 18)             │   │
│  │  • App Router with Server/Client Components          │   │
│  │  • Tailwind CSS + Framer Motion                      │   │
│  │  • Monaco Editor for code editing                    │   │
│  │  • Socket.IO Client for real-time updates            │   │
│  └─────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                      API Gateway Layer                       │
│  ┌─────────────────────────────────────────────────────┐   │
│  │         Express.js REST API + Socket.IO              │   │
│  │  • JWT-based authentication                          │   │
│  │  • Rate limiting & CORS                              │   │
│  │  • Request validation (Zod)                          │   │
│  └─────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                    Application Layer                         │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │   Session    │  │  8-Bit CPU   │  │   Discord    │     │
│  │   Manager    │  │  Simulator   │  │     OAuth    │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │  Challenge   │  │     AI       │  │  Tournament  │     │
│  │   Engine     │  │  Integration │  │   Manager    │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
└─────────────────────────────────────────────────────────────┘
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                      Data Layer                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │  PostgreSQL  │  │    Redis     │  │   AWS S3     │     │
│  │  (Prisma)    │  │  (Sessions)  │  │   (Assets)   │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
└─────────────────────────────────────────────────────────────┘
```

## Core Components

### 1. Frontend (Next.js 14)

**Technology Stack:**
- Next.js 14 with App Router
- React 18 with TypeScript strict mode
- Tailwind CSS for styling
- Zustand for client state management
- Socket.IO Client for WebSocket connections

**Key Features:**
- Server-side rendering for SEO and performance
- Client components for interactive elements
- Retro CRT visual effects with CSS animations
- Monaco Editor integration for code editing
- Real-time cursor tracking and presence indicators

**Directory Structure:**
```
apps/frontend/src/
├── app/              # Next.js App Router pages
│   ├── layout.tsx    # Root layout
│   ├── page.tsx      # Home page
│   ├── dashboard/    # User dashboard
│   ├── editor/       # Code editor
│   └── api/          # API routes
├── components/       # React components
│   ├── ui/          # Reusable UI components
│   ├── computer/    # Virtual computer UI
│   └── editor/      # Editor components
├── lib/             # Utilities and helpers
├── hooks/           # Custom React hooks
└── types/           # TypeScript definitions
```

### 2. Backend (Express + Socket.IO)

**Technology Stack:**
- Node.js 20+ with Express.js
- Socket.IO for WebSocket communication
- Prisma ORM with PostgreSQL
- Redis for session management
- Winston for logging

**Key Features:**
- RESTful API endpoints
- WebSocket event handlers
- JWT-based authentication
- Session management with Redis
- Structured logging with Winston

**Directory Structure:**
```
apps/backend/src/
├── index.ts         # Server entry point
├── routes/          # API route handlers
│   ├── auth.ts      # Authentication routes
│   ├── users.ts     # User management
│   └── sessions.ts  # Session endpoints
├── socket/          # Socket.IO handlers
│   ├── index.ts     # Socket setup
│   └── sessionManager.ts
├── middleware/      # Express middleware
│   ├── auth.ts      # JWT verification
│   └── errorHandler.ts
├── utils/           # Utilities
│   ├── logger.ts    # Winston logger
│   └── jwt.ts       # JWT helpers
└── lib/
    └── prisma.ts    # Prisma client
```

## Real-Time Architecture (Socket.IO)

### Connection Flow

```
Client                    Server
  │                        │
  ├─ Connect with JWT ────>│
  │                        ├─ Verify Token
  │                        ├─ Set socket.data.userId
  │<──── Connected ────────┤
  │                        │
  ├─ session:join ────────>│
  │                        ├─ Join Room
  │                        ├─ Update SessionManager
  │<──── session:state ────┤
  │<──── user:joined ──────┤ (broadcast to room)
  │                        │
  ├─ code:update ─────────>│
  │<──── code:update ──────┤ (broadcast to others)
  │                        │
  ├─ cursor:move ─────────>│
  │<──── cursor:move ──────┤ (broadcast to others)
```

### Event Types

**Client → Server:**
- `session:join` - Join a collaborative session
- `session:leave` - Leave a session
- `code:update` - Update code in editor
- `cursor:move` - Update cursor position
- `computer:update` - Update virtual computer state
- `code:compile` - Request code compilation

**Server → Client:**
- `session:state` - Initial session state
- `user:joined` - User joined session
- `user:left` - User left session
- `code:update` - Code changed
- `cursor:move` - Cursor moved
- `computer:update` - Computer state changed
- `code:compiled` - Compilation result

### Namespace Strategy

- **Default namespace (/)** - Global connections
- **Session rooms** - `session:{sessionId}` for collaborative sessions
- Each session can have up to 10 concurrent users (configurable)

## Database Architecture

### Prisma Schema Overview

**Core Entities:**
1. **User** - Discord-authenticated users
2. **Computer** - Virtual 8-bit computer instances
3. **Project** - Code projects with source and compiled bytecode
4. **Session** - Collaborative editing sessions
5. **Challenge** - Programming challenges
6. **Tournament** - Competitive events
7. **Achievement** - Gamification system

**Key Relationships:**
- User ➔ Computer (one-to-many)
- Computer ➔ Project (one-to-many)
- Computer ➔ Session (one-to-many)
- User ➔ SessionParticipant (one-to-many)
- Challenge ➔ ChallengeSubmission (one-to-many)
- Tournament ➔ TournamentChallenge (one-to-many)

### Indexing Strategy

```sql
-- High-traffic queries
CREATE INDEX idx_users_discord ON users(discord_id);
CREATE INDEX idx_sessions_status ON sessions(status);
CREATE INDEX idx_challenges_featured ON challenges(featured);
CREATE INDEX idx_leaderboard_score ON leaderboard_entries(tournament_id, score);
```

## Authentication Flow

### Discord OAuth 2.0

```
User                 Frontend              Backend              Discord
 │                     │                     │                     │
 ├─ Click Login ──────>│                     │                     │
 │                     ├─ Redirect ─────────>│                     │
 │                     │                     ├─ OAuth Request ────>│
 │<──────────── Redirect to Discord ─────────────────────────────┤
 │                     │                     │                     │
 ├─ Authorize ─────────────────────────────────────────────────────>│
 │<──────────────────── Callback with code ──────────────────────┤
 │                     │                     │                     │
 │                     │<─ Callback ─────────┤                     │
 │                     │                     ├─ Exchange token ───>│
 │                     │                     │<─ User data ────────┤
 │                     │                     ├─ Create/Update User │
 │                     │                     ├─ Generate JWT       │
 │                     │<─ JWT + User ───────┤                     │
 │<─ Set Cookie ───────┤                     │                     │
```

### JWT Token Structure

```json
{
  "userId": "cuid_12345",
  "username": "RetroHacker",
  "discordId": "123456789",
  "iat": 1234567890,
  "exp": 1234654290
}
```

## Caching Strategy

### Redis Usage

1. **Session Storage** - Active Socket.IO sessions
2. **Rate Limiting** - API request throttling
3. **Presence Tracking** - Online user status
4. **Temporary Data** - Compilation results cache

```
redis:/
├── session:{sessionId}        # Session metadata
├── user:presence:{userId}     # User online status
├── ratelimit:{userId}:{route} # Rate limit counters
└── compile:cache:{hash}       # Compilation cache
```

## Deployment Architecture

### Production Setup

```
┌──────────────────────────────────────────────────────────┐
│                     Load Balancer                         │
│                   (NGINX / AWS ALB)                       │
└──────────────────────────────────────────────────────────┘
              │                            │
    ┌─────────┴─────────┐      ┌──────────┴─────────┐
    │   Frontend CDN    │      │   Backend Cluster  │
    │   (Vercel/S3)     │      │   (ECS/K8s)        │
    └───────────────────┘      └────────────────────┘
                                        │
              ┌─────────────────────────┼─────────────────┐
              │                         │                 │
    ┌─────────┴────────┐    ┌──────────┴────────┐  ┌────┴─────┐
    │   PostgreSQL     │    │      Redis         │  │   S3     │
    │   (RDS/Supabase) │    │   (ElastiCache)    │  │ (Assets) │
    └──────────────────┘    └────────────────────┘  └──────────┘
```

## Security Considerations

### Authentication & Authorization
- JWT tokens with 7-day expiration
- HttpOnly cookies for token storage
- CORS configured for trusted domains
- Rate limiting per user and IP

### Data Protection
- Passwords never stored (Discord OAuth only)
- SQL injection prevention via Prisma
- XSS protection via React sanitization
- CSRF protection on state-changing operations

### Environment Variables
- Secrets stored in .env (never committed)
- Production secrets in vault (AWS Secrets Manager)
- Regular rotation of JWT secrets

## Performance Optimizations

### Frontend
- Code splitting via Next.js dynamic imports
- Image optimization with Next.js Image
- CSS-in-JS with Tailwind for minimal bundle size
- Service Worker for offline capability (PWA)

### Backend
- Database query optimization with indexes
- Redis caching for frequent queries
- Connection pooling for PostgreSQL
- Socket.IO adapter for horizontal scaling

### Real-Time
- Message batching for frequent updates
- Delta compression for large payloads
- Client-side prediction for instant feedback
- Exponential backoff for reconnection

## Monitoring & Logging

### Logging Strategy
- **Winston** for structured logging
- Log levels: error, warn, info, debug
- Separate files for errors and combined logs
- JSON format for production parsing

### Metrics
- API response times
- Socket.IO connection counts
- Database query performance
- Error rates and types

### Alerting
- Critical errors → Slack/Discord webhook
- High error rates → PagerDuty
- Performance degradation → DataDog alerts

## Scalability Plan

### Horizontal Scaling
1. **Backend Instances** - Scale via container orchestration
2. **Socket.IO Adapter** - Redis adapter for multi-instance support
3. **Database** - Read replicas for query distribution
4. **Cache Layer** - Redis Cluster for high availability

### Vertical Scaling
1. **Database** - Increase instance size for peak loads
2. **Redis** - Larger memory for session storage
3. **Compute** - More powerful instances for compilation

## Future Architecture Considerations

### Phase 2+ Enhancements
- **Microservices** - Split compilation, AI, and tournaments into separate services
- **Message Queue** - RabbitMQ/SQS for async job processing
- **CDN** - Global edge caching for assets
- **GraphQL** - Consider GraphQL for flexible querying
- **WebRTC** - Peer-to-peer communication for voice chat

---

**Last Updated:** 2025-10-16  
**Phase:** 1 - Core Foundation & Backend Architecture
