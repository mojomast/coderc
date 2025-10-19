import { io } from '../index.js'
import { logger } from '../utils/logger.js'

/**
 * Emit challenge graded event to all users in the challenge room
 */
export function emitChallengeGraded(
  challengeId: string,
  userId: string,
  username: string,
  result: {
    status: string
    score: number
    passedTests: number
    totalTests: number
  }
) {
  const room = `challenge:${challengeId}`
  io.to(room).emit('challenge:graded', {
    challengeId,
    userId,
    username,
    result,
    timestamp: new Date().toISOString(),
  })
  
  logger.info(`Challenge graded event emitted for challenge ${challengeId}`)
}

/**
 * Emit tournament update event to all users in the tournament room
 */
export function emitTournamentUpdate(
  tournamentId: string,
  type: 'registration' | 'bracket_update' | 'match_complete' | 'tournament_complete',
  data: any
) {
  const room = `tournament:${tournamentId}`
  io.to(room).emit('tournament:update', {
    tournamentId,
    type,
    data,
    timestamp: new Date().toISOString(),
  })
  
  logger.info(`Tournament update event emitted for tournament ${tournamentId}: ${type}`)
}

/**
 * Emit leaderboard update event
 */
export function emitLeaderboardUpdate(
  type: 'global' | 'challenge' | 'tournament',
  id: string | undefined,
  leaderboard: any[]
) {
  const room = type === 'global' ? 'leaderboard:global' : `leaderboard:${type}:${id}`
  io.to(room).emit('leaderboard:update', {
    type,
    id,
    leaderboard,
    timestamp: new Date().toISOString(),
  })
  
  logger.info(`Leaderboard update event emitted for ${room}`)
}

/**
 * Emit match started event for a tournament
 */
export function emitMatchStarted(
  tournamentId: string,
  matchId: string,
  participant1: any,
  participant2: any
) {
  const room = `tournament:${tournamentId}`
  io.to(room).emit('match:started', {
    tournamentId,
    matchId,
    participant1,
    participant2,
    timestamp: new Date().toISOString(),
  })
  
  logger.info(`Match started event emitted for tournament ${tournamentId}, match ${matchId}`)
}

/**
 * Emit submission started event for live feedback
 */
export function emitSubmissionStarted(
  challengeId: string,
  userId: string,
  username: string,
  submissionId: string
) {
  const room = `challenge:${challengeId}`
  io.to(room).emit('submission:started', {
    challengeId,
    userId,
    username,
    submissionId,
    timestamp: new Date().toISOString(),
  })
  
  logger.info(`Submission started event emitted for challenge ${challengeId}`)
}