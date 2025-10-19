import { Socket } from 'socket.io'
import { logger } from '../utils/logger.js'

interface SessionUser {
  userId: string
  username: string
  socketId: string
  joinedAt: Date
}

interface Session {
  id: string
  users: Map<string, SessionUser>
  createdAt: Date
}

export class SessionManager {
  private sessions: Map<string, Session> = new Map()

  async joinSession(
    socket: Socket,
    sessionId: string,
    userId: string,
    username: string
  ): Promise<void> {
    let session = this.sessions.get(sessionId)

    if (!session) {
      session = {
        id: sessionId,
        users: new Map(),
        createdAt: new Date(),
      }
      this.sessions.set(sessionId, session)
      logger.info(`Created new session: ${sessionId}`)
    }

    session.users.set(userId, {
      userId,
      username,
      socketId: socket.id,
      joinedAt: new Date(),
    })

    // Send current session state to the joining user
    socket.emit('session:state', {
      sessionId,
      users: Array.from(session.users.values()).map(u => ({
        userId: u.userId,
        username: u.username,
      })),
    })
  }

  async leaveSession(socket: Socket, sessionId: string, userId: string): Promise<void> {
    const session = this.sessions.get(sessionId)
    if (!session) return

    session.users.delete(userId)

    // Clean up empty sessions
    if (session.users.size === 0) {
      this.sessions.delete(sessionId)
      logger.info(`Deleted empty session: ${sessionId}`)
    }
  }

  handleDisconnect(socket: Socket, userId: string): void {
    // Remove user from all sessions
    for (const [sessionId, session] of this.sessions) {
      const user = session.users.get(userId)
      if (user && user.socketId === socket.id) {
        session.users.delete(userId)
        socket.to(`session:${sessionId}`).emit('user:left', {
          userId,
          username: user.username,
          timestamp: new Date().toISOString(),
        })

        if (session.users.size === 0) {
          this.sessions.delete(sessionId)
          logger.info(`Deleted empty session: ${sessionId}`)
        }
      }
    }
  }

  getSession(sessionId: string): Session | undefined {
    return this.sessions.get(sessionId)
  }

  getSessionUsers(sessionId: string): SessionUser[] {
    const session = this.sessions.get(sessionId)
    return session ? Array.from(session.users.values()) : []
  }
}
