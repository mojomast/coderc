# Session Management System

## Overview

The CoderColossusussy session management system handles the complete lifecycle of collaborative programming sessions, from creation to archival. Sessions are the primary unit of collaboration, encapsulating all state, participants, and history.

## Database Schema

### Core Models

#### Session

```prisma
model Session {
  id          String               @id @default(cuid())
  name        String
  description String?
  
  computerId  String
  computer    Computer             @relation(fields: [computerId], references: [id])
  
  status      SessionStatus        @default(ACTIVE)
  maxUsers    Int                  @default(10)
  
  // Session state
  currentCode String?              @db.Text
  cpuState    Json?
  memoryState Bytes?
  
  // Recording
  isRecording Boolean              @default(false)
  recording   SessionRecording?
  
  // Invite system
  inviteCode  String?              @unique
  
  createdAt   DateTime             @default(now())
  updatedAt   DateTime             @updatedAt
  expiresAt   DateTime?

  participants SessionParticipant[]
  snapshots    SessionSnapshot[]
}
```

#### SessionParticipant

```prisma
model SessionParticipant {
  id         String            @id @default(cuid())
  
  sessionId  String
  session    Session           @relation(fields: [sessionId])
  
  userId     String
  user       User              @relation(fields: [userId])
  
  role       ParticipantRole   @default(VIEWER)
  cursorPosition Json?          // { line, column }
  lastActivity   DateTime       @default(now())
  joinedAt   DateTime          @default(now())
  leftAt     DateTime?

  @@unique([sessionId, userId])
}
```

#### SessionSnapshot

```prisma
model SessionSnapshot {
  id          String   @id @default(cuid())
  
  sessionId   String
  session     Session  @relation(fields: [sessionId])
  
  code        String   @db.Text
  cpuState    Json     // Registers, flags, PC, SP, cycles
  memoryState Bytes    // Full 64KB dump
  
  description String?
  createdAt   DateTime @default(now())
}
```

#### SessionRecording

```prisma
model SessionRecording {
  id          String   @id @default(cuid())
  
  sessionId   String   @unique
  session     Session  @relation(fields: [sessionId])
  
  events      Json     // Array of {timestamp, type, data}
  duration    Int      // Milliseconds
  
  startedAt   DateTime
  endedAt     DateTime?
}
```

### Enums

```prisma
enum SessionStatus {
  ACTIVE      // Currently active, participants can join
  PAUSED      // Temporarily suspended
  ENDED       // Completed, read-only
}

enum ParticipantRole {
  OWNER       // Full control
  EDITOR      // Can edit code/state
  VIEWER      // Read-only
}
```

---

## Session Lifecycle

### 1. Creation

```
User initiates creation
       │
       ▼
┌──────────────────┐
│ Generate Session │
│ - ID (cuid)      │
│ - Invite Code    │
│ - Status: ACTIVE │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Create Owner     │
│ Participant      │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Initialize       │
│ In-Memory State  │
└────────┬─────────┘
         │
         ▼
    Session Ready
```

**Database Operations:**
1. `INSERT INTO sessions`
2. `INSERT INTO session_participants` (owner)

**In-Memory State:**
- Empty users map
- Null CPU state
- Empty memory (64KB zeros)
- Empty code string

### 2. Joining

```
User requests join (ID or invite code)
       │
       ▼
┌──────────────────┐
│ Find Session     │
│ - By ID          │
│ - By invite code │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Check Status     │
│ (must be ACTIVE) │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Check Max Users  │
│ (if limit set)   │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Create/Update    │
│ Participant      │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Add to In-Memory │
│ User Map         │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Join Socket.IO   │
│ Room             │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Send Initial     │
│ State            │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Notify Others    │
│ (user:joined)    │
└────────┬─────────┘
         │
         ▼
    User in Session
```

**Database Operations:**
1. `SELECT * FROM sessions WHERE id = ? OR inviteCode = ?`
2. `INSERT OR UPDATE session_participants`

**Validations:**
- Session exists and is ACTIVE
- User not already in session (or rejoin if leftAt is set)
- Max users limit not exceeded

### 3. Active Session

```
┌────────────────────────┐
│    Active Session      │
│                        │
│ Users:                 │
│ - Send state updates   │
│ - Receive sync batches │
│ - Execute actions      │
│                        │
│ Server:                │
│ - Queue updates        │
│ - Batch every 50ms     │
│ - Broadcast to room    │
│ - Record if enabled    │
└────────────────────────┘
```

**State Updates:**
- CPU state (registers, flags, PC, SP)
- Memory updates (diff-based)
- Code changes
- Cursor positions

**Persistence:**
- Auto-save to database every 5 minutes
- Immediate save on snapshot creation
- Recording events buffered in memory

### 4. Leaving

```
User disconnects or explicitly leaves
       │
       ▼
┌──────────────────┐
│ Remove from      │
│ In-Memory Map    │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Update Participant│
│ (set leftAt)     │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Leave Socket.IO  │
│ Room             │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Notify Others    │
│ (user:left)      │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Check Empty      │
│ Session?         │
└────────┬─────────┘
         │
    Yes  │  No
         │
         ▼         Continue
┌──────────────────┐
│ Save State       │
│ to Database      │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Remove from      │
│ Memory           │
└─────────────────┘
```

**Database Operations:**
1. `UPDATE session_participants SET leftAt = NOW() WHERE sessionId = ? AND userId = ?`
2. (If empty) `UPDATE sessions SET currentCode = ?, cpuState = ?, memoryState = ? WHERE id = ?`

### 5. Ending

```
Owner ends session or expiration time reached
       │
       ▼
┌──────────────────┐
│ Stop Recording   │
│ (if active)      │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Save Final State │
│ to Database      │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Update Status    │
│ (ENDED)          │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Set leftAt for   │
│ All Participants │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Notify All Users │
│ (session:ended)  │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Remove from      │
│ Memory           │
└─────────────────┘
```

**Database Operations:**
1. `UPDATE session_recordings SET endedAt = NOW(), duration = ? WHERE sessionId = ?`
2. `UPDATE sessions SET status = 'ENDED', cpuState = ?, memoryState = ?, currentCode = ? WHERE id = ?`
3. `UPDATE session_participants SET leftAt = NOW() WHERE sessionId = ? AND leftAt IS NULL`

---

## Invite System

### Invite Code Generation

Invite codes are 8-character hexadecimal strings (e.g., `A3F2B8C1`).

```typescript
function generateInviteCode(): string {
  return crypto.randomBytes(4).toString('hex').toUpperCase();
}
```

### Sharing

Users can share sessions via:
1. **Session ID**: Long CUID string (e.g., `ckl7z0v0x0000qz9x8z0x0000`)
2. **Invite Code**: Short code (e.g., `A3F2B8C1`)

Both are accepted in the join flow.

### Security

- Invite codes are unique across all sessions
- Codes can be regenerated by the owner
- Sessions can be made private (no invite code)

---

## Participant Management

### Role Hierarchy

```
OWNER
  │
  ├─► Can promote to EDITOR
  ├─► Can demote to VIEWER
  ├─► Can kick participants
  └─► Can end session

EDITOR
  │
  ├─► Can edit code
  ├─► Can modify CPU/memory
  └─► Can create snapshots

VIEWER
  │
  └─► Read-only access
```

### Role Changes

```
Owner promotes user to EDITOR
       │
       ▼
┌──────────────────┐
│ Update Participant│
│ role = EDITOR    │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Update In-Memory │
│ User Object      │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Broadcast Event  │
│ (role:changed)   │
└─────────────────┘
```

**Database Operation:**
```sql
UPDATE session_participants 
SET role = 'EDITOR' 
WHERE sessionId = ? AND userId = ?
```

---

## Snapshot System

### Creating Snapshots

```
User requests snapshot
       │
       ▼
┌──────────────────┐
│ Capture State    │
│ - Code           │
│ - CPU registers  │
│ - Memory (64KB)  │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Insert to DB     │
│ (session_snapshots)│
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Return Snapshot  │
│ ID               │
└─────────────────┘
```

### Loading Snapshots

```
User loads snapshot (by ID)
       │
       ▼
┌──────────────────┐
│ Query Snapshot   │
│ from Database    │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Validate Owner   │
│ or Editor        │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Replace In-Memory│
│ State            │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Broadcast Event  │
│ (snapshot:loaded)│
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ All Clients      │
│ Update UI        │
└─────────────────┘
```

### Use Cases

1. **Checkpoints**: Save before risky changes
2. **Teaching**: Create steps in tutorial
3. **Debugging**: Return to previous state
4. **Sharing**: Export interesting programs

---

## Recording System

### Starting Recording

```
Owner starts recording
       │
       ▼
┌──────────────────┐
│ Create Recording │
│ Entry in DB      │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Set Recording    │
│ Start Time       │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Initialize Event │
│ Buffer           │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Set isRecording  │
│ = true           │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Broadcast Event  │
│ (recording:started)│
└─────────────────┘
```

### During Recording

All state-changing events are captured:
- CPU state updates
- Memory writes
- Code changes
- User joins/leaves

Events are timestamped relative to recording start:

```typescript
{
  timestamp: 1523,  // 1.523 seconds into recording
  type: 'cpu_state',
  data: { A: 10, B: 20, PC: 256, ... }
}
```

### Stopping Recording

```
Owner stops recording
       │
       ▼
┌──────────────────┐
│ Calculate        │
│ Duration         │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Flush Events     │
│ to Database      │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Update Recording │
│ (endedAt)        │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Set isRecording  │
│ = false          │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Broadcast Event  │
│ (recording:stopped)│
└─────────────────┘
```

**Database Operation:**
```sql
UPDATE session_recordings 
SET events = ?, duration = ?, endedAt = NOW() 
WHERE sessionId = ?
```

---

## State Persistence Strategy

### In-Memory State

Active sessions are kept in memory for performance:

```typescript
interface ActiveSession {
  id: string;
  users: Map<string, SessionUser>;
  cpuState: any;
  memoryState: Buffer | null;
  currentCode: string;
  isRecording: boolean;
  recordingEvents: RecordedEvent[];
  recordingStartTime?: number;
}
```

### Database Writes

**Immediate:**
- Session creation
- Participant joins/leaves
- Snapshot creation
- Recording start/stop
- Session end

**Periodic (5 minutes):**
- Auto-save current state:
  - `currentCode`
  - `cpuState` (JSON)
  - `memoryState` (Bytes)

**On Empty:**
- Final state save when last user leaves

### Recovery

If server crashes:
1. Sessions marked as ACTIVE in database
2. State restored from last save:
   - `currentCode`, `cpuState`, `memoryState`
3. Participants marked as left (leftAt = crash time)
4. Users must rejoin to continue

---

## Performance Considerations

### Memory Usage

| Component | Size | Per Session |
|-----------|------|-------------|
| Active session metadata | ~1 KB | Yes |
| User map (10 users) | ~2 KB | Yes |
| CPU state | ~1 KB | Yes |
| Memory state | 64 KB | Yes |
| Code string (avg 5 KB) | ~5 KB | Yes |
| Recording events | Variable | If recording |
| **Total** | **~73 KB** | **Per active session** |

**Capacity Estimate:**
- 1 GB RAM = ~13,600 concurrent sessions
- 10 GB RAM = ~136,000 concurrent sessions

### Database Queries

**High Frequency (per join):**
```sql
-- 1. Find session
SELECT * FROM sessions WHERE id = ? OR inviteCode = ?;

-- 2. Create/update participant
INSERT INTO session_participants (...) ON CONFLICT UPDATE;
```

**Low Frequency:**
```sql
-- Auto-save (every 5 min per session)
UPDATE sessions SET currentCode = ?, cpuState = ?, memoryState = ? WHERE id = ?;

-- Snapshot creation (user-initiated)
INSERT INTO session_snapshots (...);
```

### Indexes

```sql
-- Sessions
CREATE INDEX idx_sessions_status ON sessions(status);
CREATE INDEX idx_sessions_invite_code ON sessions(inviteCode);

-- Participants
CREATE INDEX idx_participants_session ON session_participants(sessionId);
CREATE INDEX idx_participants_user ON session_participants(userId);

-- Snapshots
CREATE INDEX idx_snapshots_session ON session_snapshots(sessionId);
CREATE INDEX idx_snapshots_created ON session_snapshots(createdAt);
```

---

## Monitoring & Metrics

### Key Metrics

| Metric | Query | Alert Threshold |
|--------|-------|-----------------|
| Active sessions | `SELECT COUNT(*) FROM sessions WHERE status = 'ACTIVE'` | N/A |
| Users online | `SELECT COUNT(DISTINCT userId) FROM session_participants WHERE leftAt IS NULL` | N/A |
| Avg session duration | `SELECT AVG(EXTRACT(EPOCH FROM (leftAt - joinedAt))) FROM session_participants` | N/A |
| Sessions per hour | `SELECT COUNT(*) FROM sessions WHERE createdAt > NOW() - INTERVAL '1 hour'` | N/A |
| DB query latency | Prisma metrics | > 100ms |

### Logging

```typescript
// Session lifecycle
logger.info('Created session', { sessionId, ownerId });
logger.info('User joined session', { sessionId, userId, username });
logger.info('User left session', { sessionId, userId, username });
logger.info('Session ended', { sessionId, duration, participants });

// Recording
logger.info('Started recording', { sessionId });
logger.info('Stopped recording', { sessionId, duration, eventCount });

// Snapshots
logger.info('Created snapshot', { sessionId, snapshotId, description });
logger.info('Loaded snapshot', { sessionId, snapshotId });

// Errors
logger.error('Session join failed', { error, sessionId, userId });
logger.error('State save failed', { error, sessionId });
```

---

## API Examples

### Create Session

```typescript
const sessionId = await sessionManager.createSession(
  'My Coding Session',
  'computer_abc123',
  'user_xyz789',
  'Practicing assembly programming'
);
```

### Join Session

```typescript
await sessionManager.joinSession(
  socket,
  'A3F2B8C1',  // Invite code
  'user_123',
  'Alice'
);
```

### Create Snapshot

```typescript
const snapshotId = await sessionManager.createSnapshot(
  'session_abc',
  'Before refactoring main loop'
);
```

### Start Recording

```typescript
await sessionManager.startRecording('session_abc');
```

---

**Last Updated:** 2025-10-17  
**Version:** 1.0  
**Author:** CoderColossusussy Team
