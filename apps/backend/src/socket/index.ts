import { Server, Socket } from 'socket.io'
import { logger } from '../utils/logger.js'
import { verifyToken } from '../utils/jwt.js'
import { SessionManager } from './sessionManager.js'

const sessionManager = new SessionManager()

export function setupSocketHandlers(io: Server) {
  // Authentication middleware
  io.use(async (socket: Socket, next) => {
    try {
      const token = socket.handshake.auth.token
      if (!token) {
        return next(new Error('Authentication error: No token provided'))
      }

      const decoded = verifyToken(token)
      socket.data.userId = decoded.userId
      socket.data.username = decoded.username
      next()
    } catch (error) {
      next(new Error('Authentication error: Invalid token'))
    }
  })

  io.on('connection', (socket: Socket) => {
    const userId = socket.data.userId
    const username = socket.data.username

    logger.info(`User connected: ${username} (${userId})`)

    // Join session namespace
    socket.on('session:join', async (sessionId: string) => {
      try {
        await sessionManager.joinSession(socket, sessionId, userId, username)
        socket.join(`session:${sessionId}`)
        
        // Notify others in the session
        socket.to(`session:${sessionId}`).emit('user:joined', {
          userId,
          username,
          timestamp: new Date().toISOString(),
        })

        logger.info(`User ${username} joined session ${sessionId}`)
      } catch (error) {
        logger.error('Error joining session:', error)
        socket.emit('error', { message: 'Failed to join session' })
      }
    })

    // Leave session
    socket.on('session:leave', async (sessionId: string) => {
      await sessionManager.leaveSession(socket, sessionId, userId)
      socket.leave(`session:${sessionId}`)
      
      socket.to(`session:${sessionId}`).emit('user:left', {
        userId,
        username,
        timestamp: new Date().toISOString(),
      })
    })

    // Code editing events
    socket.on('code:update', (data: { sessionId: string; code: string; cursor: any }) => {
      socket.to(`session:${data.sessionId}`).emit('code:update', {
        userId,
        username,
        code: data.code,
        cursor: data.cursor,
        timestamp: new Date().toISOString(),
      })
    })

    // Cursor position updates
    socket.on('cursor:move', (data: { sessionId: string; position: any }) => {
      socket.to(`session:${data.sessionId}`).emit('cursor:move', {
        userId,
        username,
        position: data.position,
      })
    })

    // Computer state updates
    socket.on('computer:update', (data: { sessionId: string; state: any }) => {
      socket.to(`session:${data.sessionId}`).emit('computer:update', {
        userId,
        username,
        state: data.state,
        timestamp: new Date().toISOString(),
      })
    })

    // Compilation events
    socket.on('code:compile', async (_data: { sessionId: string; code: string }) => {
      // This will be implemented with the actual compiler
      socket.emit('code:compiled', {
        success: true,
        message: 'Compilation not yet implemented',
      })
    })

    // Challenge events
    socket.on('challenge:join', (challengeId: string) => {
      socket.join(`challenge:${challengeId}`)
      logger.info(`User ${username} joined challenge ${challengeId}`)
    })

    socket.on('challenge:leave', (challengeId: string) => {
      socket.leave(`challenge:${challengeId}`)
    })

    // Tournament events
    socket.on('tournament:join', (tournamentId: string) => {
      socket.join(`tournament:${tournamentId}`)
      logger.info(`User ${username} joined tournament ${tournamentId}`)
    })

    socket.on('tournament:leave', (tournamentId: string) => {
      socket.leave(`tournament:${tournamentId}`)
    })

    // Leaderboard subscription
    socket.on('leaderboard:subscribe', (type: 'global' | 'challenge' | 'tournament', id?: string) => {
      const room = type === 'global' ? 'leaderboard:global' : `leaderboard:${type}:${id}`
      socket.join(room)
      logger.info(`User ${username} subscribed to ${room}`)
    })

    socket.on('leaderboard:unsubscribe', (type: 'global' | 'challenge' | 'tournament', id?: string) => {
      const room = type === 'global' ? 'leaderboard:global' : `leaderboard:${type}:${id}`
      socket.leave(room)
    })

    // Disconnect handling
    socket.on('disconnect', () => {
      logger.info(`User disconnected: ${username} (${userId})`)
      sessionManager.handleDisconnect(socket, userId)
    })
  })
}
