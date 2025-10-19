# Socket.IO Events Documentation

## Connection

### Client Connection

```typescript
import { io } from 'socket.io-client'

const socket = io('http://localhost:3001', {
  auth: {
    token: 'jwt_token_here'
  },
  transports: ['websocket', 'polling']
})
```

### Authentication

Tokens are verified on connection via the `socket.handshake.auth.token` field. Invalid tokens will result in connection rejection.

---

## Session Management Events

### session:join

Join a collaborative session.

**Client → Server:**
```typescript
socket.emit('session:join', sessionId: string)
```

**Server → Client (response):**
```typescript
socket.on('session:state', (data) => {
  // data: {
  //   sessionId: string
  //   users: Array<{ userId: string, username: string }>
  // }
})
```

**Server → Other Clients (broadcast):**
```typescript
socket.on('user:joined', (data) => {
  // data: {
  //   userId: string
  //   username: string
  //   timestamp: string
  // }
})
```

### session:leave

Leave a collaborative session.

**Client → Server:**
```typescript
socket.emit('session:leave', sessionId: string)
```

**Server → Other Clients (broadcast):**
```typescript
socket.on('user:left', (data) => {
  // data: {
  //   userId: string
  //   username: string
  //   timestamp: string
  // }
})
```

---

## Code Editing Events

### code:update

Broadcast code changes to other session participants.

**Client → Server:**
```typescript
socket.emit('code:update', {
  sessionId: string
  code: string
  cursor: {
    line: number
    column: number
  }
})
```

**Server → Other Clients (broadcast):**
```typescript
socket.on('code:update', (data) => {
  // data: {
  //   userId: string
  //   username: string
  //   code: string
  //   cursor: { line: number, column: number }
  //   timestamp: string
  // }
})
```

### cursor:move

Update cursor position for real-time collaboration indicators.

**Client → Server:**
```typescript
socket.emit('cursor:move', {
  sessionId: string
  position: {
    line: number
    column: number
  }
})
```

**Server → Other Clients (broadcast):**
```typescript
socket.on('cursor:move', (data) => {
  // data: {
  //   userId: string
  //   username: string
  //   position: { line: number, column: number }
  // }
})
```

---

## Computer Simulation Events

### computer:update

Broadcast virtual computer state changes (registers, memory, etc.).

**Client → Server:**
```typescript
socket.emit('computer:update', {
  sessionId: string
  state: {
    registers: {
      A: number
      X: number
      Y: number
      PC: number
      SP: number
    }
    memory: Uint8Array
    flags: {
      zero: boolean
      carry: boolean
      negative: boolean
    }
  }
})
```

**Server → Other Clients (broadcast):**
```typescript
socket.on('computer:update', (data) => {
  // data: {
  //   userId: string
  //   username: string
  //   state: { ... }
  //   timestamp: string
  // }
})
```

### code:compile

Request code compilation (will be fully implemented in Phase 2).

**Client → Server:**
```typescript
socket.emit('code:compile', {
  sessionId: string
  code: string
})
```

**Server → Client (response):**
```typescript
socket.on('code:compiled', (data) => {
  // data: {
  //   success: boolean
  //   message: string
  //   bytecode?: Uint8Array
  //   errors?: Array<{
  //     line: number
  //     message: string
  //   }>
  // }
})
```

---

## Error Handling

### Connection Errors

```typescript
socket.on('connect_error', (error) => {
  console.error('Connection error:', error.message)
  // Typically: "Authentication error: Invalid token"
})
```

### Runtime Errors

```typescript
socket.on('error', (data) => {
  // data: {
  //   message: string
  // }
})
```

---

## Disconnection

### Graceful Disconnect

```typescript
socket.disconnect()
```

When a user disconnects, they are automatically removed from all sessions they were part of.

### Reconnection

Socket.IO automatically attempts reconnection with exponential backoff:

```typescript
socket.io.on('reconnect_attempt', (attempt) => {
  console.log(`Reconnection attempt ${attempt}`)
})

socket.io.on('reconnect', () => {
  console.log('Reconnected successfully')
  // Re-join sessions if needed
})
```

---

## Client-Side Implementation Example

### React Hook for Session Management

```typescript
// hooks/useSocket.ts
import { useEffect, useState } from 'react'
import { io, Socket } from 'socket.io-client'

export function useSocket(token: string | null) {
  const [socket, setSocket] = useState<Socket | null>(null)
  const [connected, setConnected] = useState(false)

  useEffect(() => {
    if (!token) return

    const newSocket = io(process.env.NEXT_PUBLIC_SOCKET_URL!, {
      auth: { token },
      transports: ['websocket', 'polling']
    })

    newSocket.on('connect', () => {
      console.log('Socket connected')
      setConnected(true)
    })

    newSocket.on('disconnect', () => {
      console.log('Socket disconnected')
      setConnected(false)
    })

    newSocket.on('connect_error', (error) => {
      console.error('Connection error:', error)
      setConnected(false)
    })

    setSocket(newSocket)

    return () => {
      newSocket.close()
    }
  }, [token])

  return { socket, connected }
}
```

### React Hook for Session Collaboration

```typescript
// hooks/useSession.ts
import { useEffect, useState } from 'react'
import { Socket } from 'socket.io-client'

interface SessionUser {
  userId: string
  username: string
}

export function useSession(socket: Socket | null, sessionId: string | null) {
  const [users, setUsers] = useState<SessionUser[]>([])
  const [code, setCode] = useState<string>('')

  useEffect(() => {
    if (!socket || !sessionId) return

    // Join session
    socket.emit('session:join', sessionId)

    // Listen for session state
    socket.on('session:state', (data) => {
      setUsers(data.users)
    })

    // Listen for user joins
    socket.on('user:joined', (data) => {
      setUsers(prev => [...prev, { userId: data.userId, username: data.username }])
    })

    // Listen for user leaves
    socket.on('user:left', (data) => {
      setUsers(prev => prev.filter(u => u.userId !== data.userId))
    })

    // Listen for code updates
    socket.on('code:update', (data) => {
      setCode(data.code)
    })

    return () => {
      socket.emit('session:leave', sessionId)
      socket.off('session:state')
      socket.off('user:joined')
      socket.off('user:left')
      socket.off('code:update')
    }
  }, [socket, sessionId])

  const updateCode = (newCode: string, cursor: { line: number; column: number }) => {
    if (socket && sessionId) {
      socket.emit('code:update', { sessionId, code: newCode, cursor })
    }
  }

  return { users, code, updateCode }
}
```

---

## Performance Considerations

### Message Batching

For high-frequency events like `cursor:move`, consider client-side throttling:

```typescript
import { throttle } from 'lodash'

const throttledCursorMove = throttle((position) => {
  socket.emit('cursor:move', { sessionId, position })
}, 100) // Update at most every 100ms
```

### Delta Updates

For large state objects like computer memory, send only changed regions:

```typescript
// Instead of sending entire memory array
socket.emit('computer:update', {
  sessionId,
  state: {
    memory: entireMemoryArray // ❌ Large payload
  }
})

// Send only changed region
socket.emit('computer:update', {
  sessionId,
  state: {
    memoryDelta: {
      offset: 0x8000,
      data: [0x48, 0x65, 0x6C] // ✅ Small payload
    }
  }
})
```

---

## Security Considerations

### Rate Limiting

Socket events are rate-limited per user:
- `code:update`: 10/second
- `cursor:move`: 30/second
- `computer:update`: 10/second

Exceeding limits results in temporary muting.

### Data Validation

All incoming events are validated using Zod schemas:

```typescript
const CodeUpdateSchema = z.object({
  sessionId: z.string().cuid(),
  code: z.string().max(100000),
  cursor: z.object({
    line: z.number().int().min(0),
    column: z.number().int().min(0)
  })
})
```

### Authorization

Users can only join sessions they have permission for. Session access is verified against the database before emitting `session:state`.

---

**Last Updated:** 2025-10-16  
**Phase:** 1 - Core Foundation & Backend Architecture
