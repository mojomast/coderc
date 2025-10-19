import express from 'express'
import { createServer } from 'http'
import { Server } from 'socket.io'
import cors from 'cors'
import helmet from 'helmet'
import dotenv from 'dotenv'
import { logger } from './utils/logger.js'
import { errorHandler } from './middleware/errorHandler.js'
import { setupSocketHandlers } from './socket/index.js'
import authRoutes from './routes/auth.js'
import userRoutes from './routes/users.js'
import sessionRoutes from './routes/sessions.js'
import challengesRoutes from './routes/challenges.js'
import tournamentsRoutes from './routes/tournaments.js'
import profilesRoutes from './routes/profiles.js'
import leaderboardsRoutes from './routes/leaderboards.js'

dotenv.config()

const app = express()
const httpServer = createServer(app)
const io = new Server(httpServer, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
  },
  transports: ['websocket', 'polling'],
})

// Middleware
app.use(helmet())
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
}))
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// API Routes
app.use('/api/auth', authRoutes)
app.use('/api/users', userRoutes)
app.use('/api/sessions', sessionRoutes)
app.use('/api/challenges', challengesRoutes)
app.use('/api/tournaments', tournamentsRoutes)
app.use('/api/profiles', profilesRoutes)
app.use('/api/leaderboards', leaderboardsRoutes)

// Socket.IO setup
setupSocketHandlers(io)

// Error handling
app.use(errorHandler)

const PORT = process.env.PORT || 3001

httpServer.listen(PORT, () => {
  logger.info(`🚀 Server running on port ${PORT}`)
  logger.info(`📡 Socket.IO ready for connections`)
  logger.info(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`)
})

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, closing server...')
  httpServer.close(() => {
    logger.info('Server closed')
    process.exit(0)
  })
})

export { io }
