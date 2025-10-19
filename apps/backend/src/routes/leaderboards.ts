/**
 * Leaderboard API Routes
 * 
 * Endpoints for global rankings, challenge leaderboards, and tournament standings
 */

import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { ELORankingSystem } from '../services/ELORankingSystem';

const router = Router();
const prisma = new PrismaClient();

/**
 * GET /api/leaderboards/global
 * Get global ELO leaderboard
 */
router.get('/global', async (req: Request, res: Response) => {
  try {
    const { page = '1', limit = '50' } = req.query;
    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);

    // Fetch all users with ELO and XP data
    const users = await prisma.user.findMany({
      select: {
        id: true,
        username: true,
        avatar: true,
        elo: true,
        totalXP: true,
        createdAt: true,
        _count: {
          select: {
            challenges: true,
          },
        },
      },
    });

    // Map users to leaderboard format
    const usersWithElo = users.map(user => ({
      id: user.id,
      name: user.username,
      elo: user.elo,
      totalXP: user.totalXP,
    }));

    // Use ELORankingSystem to generate leaderboard
    const leaderboard = ELORankingSystem.getLeaderboard(
      usersWithElo,
      pageNum,
      limitNum
    );

    // Enrich with additional data
    const enrichedPlayers = await Promise.all(
      leaderboard.players.map(async (player) => {
        const user = users.find(u => u.id === player.id);
        const { level } = ELORankingSystem.getLevelFromXP(player.totalXP);
        const rankTier = ELORankingSystem.getRankFromELO(player.elo);

        return {
          rank: player.rank,
          userId: player.id,
          username: player.name,
          avatar: user?.avatar,
          elo: player.elo,
          rankTier: rankTier,
          level: level,
          totalXP: player.totalXP,
          challengesCompleted: user?._count.challenges || 0,
        };
      })
    );

    res.json({
      leaderboard: enrichedPlayers,
      pagination: {
        page: pageNum,
        limit: limitNum,
        totalPages: leaderboard.totalPages,
        total: users.length,
      },
    });
  } catch (error: any) {
    console.error('Error fetching global leaderboard:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/leaderboards/challenges/:challengeId
 * Get leaderboard for a specific challenge
 */
router.get('/challenges/:challengeId', async (req: Request, res: Response) => {
  try {
    const { challengeId } = req.params;
    const { page = '1', limit = '50' } = req.query;
    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);

    // Check if challenge exists
    const challenge = await prisma.challenge.findUnique({
      where: { id: challengeId },
      select: {
        id: true,
        title: true,
        difficulty: true,
      },
    });

    if (!challenge) {
      return res.status(404).json({ error: 'Challenge not found' });
    }

    // Get best submission for each user
    const submissions = await prisma.challengeSubmission.findMany({
      where: {
        challengeId,
        status: 'ACCEPTED',
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            avatar: true,
          },
        },
      },
      orderBy: [
        { score: 'desc' },
        { executionTime: 'asc' },
      ],
    });

    // Group by user, keep best score
    const userBestScores = new Map<string, typeof submissions[0]>();
    submissions.forEach(submission => {
      const existing = userBestScores.get(submission.userId);
      if (!existing || 
          submission.score! > existing.score! ||
          (submission.score === existing.score && submission.executionTime! < existing.executionTime!)) {
        userBestScores.set(submission.userId, submission);
      }
    });

    const sortedSubmissions = Array.from(userBestScores.values())
      .sort((a, b) => {
        if (b.score !== a.score) return b.score! - a.score!;
        return a.executionTime! - b.executionTime!;
      });

    // Paginate
    const total = sortedSubmissions.length;
    const totalPages = Math.ceil(total / limitNum);
    const start = (pageNum - 1) * limitNum;
    const paginatedSubmissions = sortedSubmissions.slice(start, start + limitNum);

    const leaderboard = paginatedSubmissions.map((submission, index) => ({
      rank: start + index + 1,
      userId: submission.user.id,
      username: submission.user.username,
      avatar: submission.user.avatar,
      score: submission.score!,
      executionTime: submission.executionTime!,
      submittedAt: submission.submittedAt,
    }));

    res.json({
      challenge: {
        id: challenge.id,
        title: challenge.title,
        difficulty: challenge.difficulty,
      },
      leaderboard,
      pagination: {
        page: pageNum,
        limit: limitNum,
        totalPages,
        total,
      },
    });
  } catch (error: any) {
    console.error('Error fetching challenge leaderboard:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/leaderboards/tournaments/:tournamentId
 * Get leaderboard for a specific tournament
 */
router.get('/tournaments/:tournamentId', async (req: Request, res: Response) => {
  try {
    const { tournamentId } = req.params;
    const { page = '1', limit = '50' } = req.query;
    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);

    // Check if tournament exists
    const tournament = await prisma.tournament.findUnique({
      where: { id: tournamentId },
      select: {
        id: true,
        name: true,
        status: true,
      },
    });

    if (!tournament) {
      return res.status(404).json({ error: 'Tournament not found' });
    }

    // Get leaderboard entries
    const entries = await prisma.leaderboardEntry.findMany({
      where: { tournamentId },
      orderBy: [
        { score: 'desc' },
      ],
    });

    // Fetch user data separately
    const userIds = entries.map(e => e.userId);
    const users = await prisma.user.findMany({
      where: { id: { in: userIds } },
      select: {
        id: true,
        username: true,
        avatar: true,
      },
    });

    const userMap = new Map(users.map(u => [u.id, u]));

    // Paginate
    const total = entries.length;
    const totalPages = Math.ceil(total / limitNum);
    const start = (pageNum - 1) * limitNum;
    const paginatedEntries = entries.slice(start, start + limitNum);

    const leaderboard = paginatedEntries.map((entry, index) => {
      const user = userMap.get(entry.userId);
      return {
        rank: entry.rank || (start + index + 1),
        userId: entry.userId,
        username: user?.username || 'Unknown',
        avatar: user?.avatar,
        score: entry.score,
        updatedAt: entry.updatedAt,
      };
    });

    res.json({
      tournament: {
        id: tournament.id,
        name: tournament.name,
        status: tournament.status,
      },
      leaderboard,
      pagination: {
        page: pageNum,
        limit: limitNum,
        totalPages,
        total,
      },
    });
  } catch (error: any) {
    console.error('Error fetching tournament leaderboard:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
