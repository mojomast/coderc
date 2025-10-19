# CoderColossusussy Collaboration System

## Overview

The CoderColossusussy collaboration system enables real-time multi-user programming sessions where multiple participants can simultaneously interact with a shared 8-bit computer simulator. The system supports live code editing, CPU state synchronization, memory updates, session recording, and role-based access control.

## Architecture

### High-Level Design

```
┌─────────────────────────────────────────────────────────────┐
│                     Frontend Clients                         │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐   │
│  │ Client 1 │  │ Client 2 │  │ Client 3 │  │ Client N │   │
│  └─────┬────┘  └─────┬────┘  └─────┬────┘  └─────┬────┘   │
│        │              │              │              │         │
│        └──────────────┴──────────────┴──────────────┘         │
│                            │                                   │
│                   Socket.IO WebSocket                         │
│                            │                                   │
└────────────────────────────┼───────────────────────────────────┘
                             │
┌────────────────────────────┼───────────────────────────────────┐
│                     Backend Server                            │
│                            │                                   │
│  ┌─────────────────────────▼──────────────────────────┐      │
│  │     CollaborativeSessionManager                     │      │
│  │  - Session lifecycle management                     │      │
│  │  - Real-time state synchronization                  │      │
│  │  - Message batching (50ms intervals)                │      │
│  │  - Recording & snapshots                            │      │
│  └──────────────────┬──────────────────────────────────┘      │
│                     │                                          │
│  ┌─────────────────┴──────────────────────────────────┐      │
│  │              Socket.IO Event Handlers               │      │
│  │  - session:create, session:join, session:leave      │      │
│  │  - session:cpu_update, session:memory_update        │      │
│  │  - session:code_update, session:cursor_move         │      │
│  │  - session:start_recording, session:stop_recording  │      │
│  └──────────────────┬──────────────────────────────────┘      │
│                     │                                          │
│  ┌─────────────────▼──────────────────────────────────┐      │
│  │              PostgreSQL Database                    │      │
│  │  - Sessions, SessionParticipants                    │      │
│  │  - SessionSnapshots, SessionRecordings              │      │
│  │  - Persistent state storage                         │      │
│  └─────────────────────────────────────────────────────┘      │
└────────────────────────────────────────────────────────────────┘
```

### Components

#### 1. Frontend Layer

**CollaborativeSessionProvider (React Context)**
- Manages WebSocket connection via Socket.IO client
- Handles session state (users, CPU state, memory, code)
- Provides hooks for components to interact with sessions
- Implements client-side state updates and optimistic UI

**UserPresencePanel Component**
- Displays active session participants
- Shows user roles (Owner, Editor, Viewer)
- Real-time presence indicators
- Session metadata (name, status, recording state)

**Collaborative Code Editor (Future)**
- Monaco Editor integration
- Remote cursor visualization
- Operational Transformation for conflict resolution
- Syntax highlighting for assembly language

#### 2. Backend Layer

**CollaborativeSessionManager**
- Central hub for all session operations
- Maintains in-memory state for active sessions
- Implements message batching for performance
- Handles database persistence
- Manages recording and snapshot systems

**Socket.IO Event Handlers**
- Register event listeners for each client connection
- Validate and authorize requests
- Route events to SessionManager
- Emit broadcasts to session rooms

**Database Layer (Prisma ORM)**
- Persists session state across restarts
- Stores snapshots for time-travel debugging
- Records session events for playback
- Manages user roles and permissions

---

## Event System

### Socket.IO Events

#### Client → Server Events

| Event | Payload | Description |
|-------|---------|-------------|
| `session:create` | `{ name, computerId, description? }` | Create a new session |
| `session:join` | `{ sessionIdOrCode }` | Join session by ID or invite code |
| `session:leave` | `{ sessionId }` | Leave a session |
| `session:cpu_update` | `{ sessionId, cpuState }` | Broadcast CPU state change |
| `session:memory_update` | `{ sessionId, address, data }` | Update memory region (diff-based) |
| `session:code_update` | `{ sessionId, code, cursorPosition? }` | Update shared code |
| `session:cursor_move` | `{ sessionId, position }` | Update cursor position |
| `session:start_recording` | `{ sessionId }` | Start recording session |
| `session:stop_recording` | `{ sessionId }` | Stop recording session |
| `session:create_snapshot` | `{ sessionId, description? }` | Create state snapshot |
| `session:load_snapshot` | `{ sessionId, snapshotId }` | Load saved snapshot |

#### Server → Client Events

| Event | Payload | Description |
|-------|---------|-------------|
| `session:joined` | `{ sessionId, name, users, cpuState, memoryState, currentCode, isRecording }` | Initial session state |
| `user:joined` | `{ userId, username, role, timestamp }` | User joined notification |
| `user:left` | `{ userId, username, timestamp }` | User left notification |
| `sync:batch` | `{ updates: { cpu_state, memory_update, code_update, cursor_move }, timestamp }` | Batched state updates |
| `recording:started` | `{ timestamp }` | Recording started |
| `recording:stopped` | `{ duration, timestamp }` | Recording stopped |
| `snapshot:loaded` | `{ code, cpuState, memoryState, timestamp }` | Snapshot loaded |

---

## Message Batching Strategy

To optimize network bandwidth and reduce event overhead, the system batches updates every **50ms**.

### How It Works

1. **Queueing**: State updates (CPU, memory, code, cursor) are queued instead of immediately broadcast
2. **Grouping**: Messages are grouped by type within each session
3. **Batching**: Every 50ms, queued messages are combined into a single `sync:batch` event
4. **Broadcasting**: The batch is sent to all clients in the session room

### Benefits

- Reduces socket events from potentially 1000+ per second to ~20 per second
- Preserves chronological order within message types
- Allows clients to apply multiple updates in a single render cycle
- Significantly lowers bandwidth usage

### Example Batch

```json
{
  "updates": {
    "cpu_state": [
      { "userId": "user1", "data": { "A": 10, "B": 20, "PC": 256 }, "timestamp": 1634567890123 }
    ],
    "memory_update": [
      { "userId": "user1", "data": { "address": 0xFF00, "data": "AABBCCxDD==" }, "timestamp": 1634567890125 },
      { "userId": "user1", "data": { "address": 0xFF04, "data": "11223344==" }, "timestamp": 1634567890127 }
    ],
    "code_update": [
      { "userId": "user2", "data": { "code": "LD A, 5\nINC A", "cursorPosition": { "line": 2, "column": 5 } }, "timestamp": 1634567890130 }
    ],
    "cursor_move": [
      { "userId": "user2", "data": { "line": 2, "column": 6 }, "timestamp": 1634567890135 },
      { "userId": "user3", "data": { "line": 5, "column": 0 }, "timestamp": 1634567890138 }
    ]
  },
  "timestamp": 1634567890140
}
```

---

## Role-Based Access Control

### Roles

| Role | Permissions |
|------|-------------|
| **OWNER** | Full control: edit code, modify CPU/memory, manage participants, start/stop recording, create/load snapshots |
| **EDITOR** | Can edit code, modify CPU/memory state, create snapshots |
| **VIEWER** | Read-only: view all state but cannot modify |

### Role Assignment

- Session creator is automatically assigned **OWNER**
- Users joining via invite link are assigned **VIEWER** by default
- Owners can promote users to **EDITOR**
- Owners can demote users to **VIEWER**

---

## State Synchronization Flow

### 1. Initial Join

```
Client                    Server                   Database
  │                        │                          │
  ├──session:join────────►│                          │
  │                        ├──Query session───────►│
  │                        │◄──Session data──────────┤
  │                        ├──Load active state      │
  │◄──session:joined───────┤  (from memory or DB)    │
  │                        │                          │
  │◄──sync:batch───────────┤  (ongoing updates)      │
```

### 2. Code Update

```
Client A                  Server                  Client B, C, ...
  │                        │                          │
  ├──session:code_update──►│                          │
  │                        ├──Queue message           │
  │                        │  (in batch queue)        │
  │                        │                          │
  │                   [After 50ms]                    │
  │                        │                          │
  │◄──sync:batch───────────┼──sync:batch──────────►│
  │  (includes code update)│                          │
```

### 3. CPU State Update (During Execution)

```
Client A (Owner)          Server                  All Clients
  │                        │                          │
  │ [CPU step executed]    │                          │
  ├──session:cpu_update───►│                          │
  │                        ├──Queue message           │
  │                        │                          │
  │                   [Batch interval]                │
  │                        │                          │
  │◄──sync:batch───────────┼──sync:batch──────────►│
  │  { cpu_state: [...] }  │                          │
```

---

## Recording & Playback System

### Recording

When recording is started:
1. Server creates `SessionRecording` entry in database
2. All subsequent events are captured with timestamps relative to recording start
3. Events include: CPU updates, memory changes, code edits, user actions
4. Recording stops when manually stopped or session ends

### Event Storage Format

```typescript
interface RecordedEvent {
  timestamp: number;        // Milliseconds since recording start
  type: string;             // 'cpu_state', 'memory_update', 'code_update', etc.
  data: any;                // Event-specific payload
}
```

### Playback (Future Enhancement)

Playback system will:
- Load recording from database
- Create a "spectator" session
- Replay events at original timestamps (with speed controls)
- Allow seeking to specific points in time

---

## Snapshot System

### Purpose

Snapshots capture the complete state of a session at a specific point in time:
- Full 64KB memory dump
- CPU register state (A, B, C, D, PC, SP, FLAGS, cycles)
- Current assembly code
- Optional description

### Use Cases

1. **Debugging**: Save state before experimenting
2. **Checkpointing**: Mark progress milestones
3. **Teaching**: Create instructional snapshots
4. **Sharing**: Export interesting states

### Storage

Snapshots are stored in the `SessionSnapshot` table with:
- Binary memory dump (64KB Bytes)
- JSON CPU state
- Text code
- Timestamp and description

---

## Performance Optimizations

### 1. Message Batching
- 50ms interval batching reduces event volume by ~95%
- Grouped by type for efficient client processing

### 2. Diff-Based Memory Updates
- Only send changed memory regions
- Base64 encoding for binary data
- Address + data pairs instead of full dumps

### 3. Client-Side Prediction
- Apply local updates immediately for responsiveness
- Reconcile with server state on sync
- Roll back if conflicts detected

### 4. Session State Caching
- Active sessions kept in memory
- Database writes on: snapshot creation, recording stop, session end
- Auto-save every 5 minutes for crash recovery

### 5. Room-Based Broadcasting
- Socket.IO rooms per session
- Broadcasts only reach session members
- Reduces unnecessary traffic

---

## Security Considerations

### 1. Authentication
- JWT tokens required for Socket.IO connection
- User ID and username verified on connect
- Invalid tokens rejected before join

### 2. Authorization
- Role checks before state modifications
- Viewers cannot emit write events
- Editors cannot manage participants

### 3. Rate Limiting
- CPU/memory updates limited to 60 per second per user
- Code updates limited to 10 per second
- Prevents spam and DoS attacks

### 4. Input Validation
- All event payloads validated
- Memory addresses checked for bounds (0x0000-0xFFFF)
- Code length limited to 100KB

### 5. Session Isolation
- Sessions use unique IDs and invite codes
- Room-based broadcasting prevents cross-session leaks
- Participants list verified on each action

---

## Error Handling

### Connection Errors

| Error | Handling |
|-------|----------|
| Socket disconnect | Auto-reconnect with exponential backoff |
| Join failure | Display error message, allow retry |
| Invalid invite code | Clear error notification |

### State Sync Errors

| Error | Handling |
|-------|----------|
| Conflicting edits | Last-write-wins (future: OT/CRDT) |
| Missing session | Remove from local state, redirect to lobby |
| Permission denied | Show toast notification, revert optimistic update |

### Database Errors

| Error | Handling |
|-------|----------|
| Save failure | Retry with exponential backoff (3 attempts) |
| Snapshot creation error | Alert user, rollback transaction |
| Recording corruption | Mark recording as incomplete |

---

## Future Enhancements

### 1. Operational Transformation (OT)
- Replace last-write-wins with proper conflict resolution
- Enable true concurrent editing without data loss

### 2. Voice Chat Integration
- WebRTC audio channels per session
- Push-to-talk for organized discussions
- Spatial audio based on user roles

### 3. Shared Breakpoints
- Collaborative debugging with shared breakpoints
- Pause execution for all users
- Step through code together

### 4. Session Templates
- Save session configurations
- Quick-start common scenarios (tutorials, challenges, etc.)
- Pre-loaded code and memory states

### 5. Replay Analysis
- Visualize execution flow over time
- Performance profiling from recordings
- Generate animated GIFs of sessions

---

## Metrics & Monitoring

### Key Metrics

| Metric | Target | Measurement |
|--------|--------|-------------|
| Message latency | < 100ms | Time from emit to receive |
| Batch processing time | < 10ms | Server-side batch creation |
| Session creation time | < 500ms | From request to joined |
| Concurrent sessions | 1000+ | Active sessions per server instance |
| Concurrent users per session | 10 | Tested and stable |
| Memory usage per session | < 100KB | In-memory state size |

### Monitoring

- Log all session lifecycle events (create, join, leave, end)
- Track Socket.IO connection/disconnection rates
- Monitor database query performance
- Alert on high error rates or long latencies

---

## API Reference

See `sessionHandlers.ts` for complete Socket.IO event handler implementations.

See `CollaborativeSessionManager.ts` for full method signatures and documentation.

---

**Last Updated:** 2025-10-17  
**Version:** 1.0  
**Author:** CoderColossusussy Team
