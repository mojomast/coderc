/**
 * Profile API Routes
 * 
 * Endpoints for user profile data, stats, achievements, and activity
 */

import { Router, Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { ELORankingSystem } from '../services/ELORankingSystem';

const router = Router();
const prisma = new PrismaClient();

/**
 * GET /api/profiles/:userId
 * Get user profile with stats
 */
router.get('/:userId', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;

    // Fetch user with relations
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        achievements: {
          include: {
            achievement: true,
          },
          orderBy: {
            unlockedAt: 'desc',
          },
        },
        challenges: {
          include: {
            challenge: true,
          },
          orderBy: {
            submittedAt: 'desc',
          },
          take: 10,
        },
        _count: {
          select: {
            challenges: true,
            following: true,
            followers: true,
          },
        },
      },
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Calculate tournament stats
    const tournamentStats = await prisma.leaderboardEntry.findMany({
      where: { userId },
      include: {
        tournament: {
          select: {
            id: true,
            name: true,
            status: true,
          },
        },
      },
      orderBy: {
        updatedAt: 'desc',
      },
    });

    // Calculate challenge stats
    const challengeStats = await prisma.challengeSubmission.groupBy({
      by: ['status'],
      where: { userId },
      _count: {
        status: true,
      },
    });

    // Use real ELO and XP data from user model
    const { level, currentLevelXP, nextLevelXP } = ELORankingSystem.getLevelFromXP(user.totalXP);
    const rank = ELORankingSystem.getRankFromELO(user.elo);

    const profile = {
      id: user.id,
      username: user.username,
      avatar: user.avatar,
      role: user.role,
      createdAt: user.createdAt,
      
      stats: {
        elo: user.elo,
        rank: rank,
        totalXP: user.totalXP,
        level: level,
        currentLevelXP: currentLevelXP,
        nextLevelXP: nextLevelXP,
        challengesCompleted: user._count.challenges,
        tournamentsPlayed: tournamentStats.length,
        following: user._count.following,
        followers: user._count.followers,
      },

      challengeStats: {
        total: user._count.challenges,
        accepted: challengeStats.find(s => s.status === 'ACCEPTED')?._count.status || 0,
        pending: challengeStats.find(s => s.status === 'PENDING')?._count.status || 0,
        wrongAnswer: challengeStats.find(s => s.status === 'WRONG_ANSWER')?._count.status || 0,
      },

      recentSubmissions: user.challenges.slice(0, 5).map(submission => ({
        id: submission.id,
        challengeId: submission.challengeId,
        challengeTitle: submission.challenge.title,
        status: submission.status,
        score: submission.score,
        submittedAt: submission.submittedAt,
      })),

      achievements: user.achievements.map(ua => ({
        id: ua.achievement.id,
        name: ua.achievement.name,
        description: ua.achievement.description,
        icon: ua.achievement.icon,
        category: ua.achievement.category,
        points: ua.achievement.points,
        unlockedAt: ua.unlockedAt,
      })),

      tournaments: tournamentStats.slice(0, 10).map(entry => ({
        id: entry.tournament.id,
        name: entry.tournament.name,
        status: entry.tournament.status,
        score: entry.score,
        rank: entry.rank,
      })),
    };

    res.json(profile);
  } catch (error: any) {
    console.error('Error fetching profile:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
