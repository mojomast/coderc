/**
 * Tournament API Routes
 * 
 * Endpoints:
 * - GET    /tournaments          - List all tournaments
 * - GET    /tournaments/:id      - Get tournament details with bracket
 * - POST   /tournaments          - Create tournament (admin)
 * - PUT    /tournaments/:id      - Update tournament (admin)
 * - POST   /tournaments/:id/register - Register for tournament
 * - POST   /tournaments/:id/start - Start tournament (admin)
 * - GET    /tournaments/:id/leaderboard - Get tournament standings
 */

import { Router, Request, Response } from 'express';
import { PrismaClient, UserRole, TournamentStatus } from '@prisma/client';
import { authenticateJWT } from '../middleware/auth';
import { TournamentBracketGenerator, Participant } from '../services/TournamentBracketGenerator';

const router = Router();
const prisma = new PrismaClient();

/**
 * GET /tournaments
 * List all tournaments
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    const { status, page = '1', limit = '20' } = req.query;

    const where: any = {};
    if (status) where.status = status as TournamentStatus;

    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const skip = (pageNum - 1) * limitNum;

    const [tournaments, total] = await Promise.all([
      prisma.tournament.findMany({
        where,
        skip,
        take: limitNum,
        orderBy: { startTime: 'desc' },
        include: {
          _count: {
            select: { leaderboard: true, challenges: true },
          },
        },
      }),
      prisma.tournament.count({ where }),
    ]);

    res.json({
      tournaments,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (error: any) {
    console.error('Error fetching tournaments:', error);
    res.status(500).json({ error: 'Failed to fetch tournaments' });
  }
});

/**
 * GET /tournaments/:id
 * Get tournament details with bracket
 */
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const tournament = await prisma.tournament.findUnique({
      where: { id },
      include: {
        challenges: {
          include: {
            challenge: {
              select: {
                id: true,
                title: true,
                difficulty: true,
                points: true,
              },
            },
          },
        },
        leaderboard: {
          orderBy: { rank: 'asc' },
          take: 100,
        },
      },
    });

    if (!tournament) {
      return res.status(404).json({ error: 'Tournament not found' });
    }

    // Parse bracket if exists
    let bracket = null;
    if (tournament.rules && typeof tournament.rules === 'object') {
      bracket = (tournament.rules as any).bracket || null;
    }

    res.json({
      ...tournament,
      bracket,
    });
  } catch (error: any) {
    console.error('Error fetching tournament:', error);
    res.status(500).json({ error: 'Failed to fetch tournament' });
  }
});

/**
 * POST /tournaments
 * Create new tournament (admin only)
 */
router.post('/', authenticateJWT, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.userId;
    
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user || (user.role !== UserRole.ADMIN && user.role !== UserRole.MODERATOR)) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const {
      name,
      description,
      startTime,
      endTime,
      maxParticipants,
      prizePool,
      bracketType = 'SINGLE_ELIMINATION',
      challengeIds,
    } = req.body;

    const tournament = await prisma.tournament.create({
      data: {
        name,
        description,
        startTime: new Date(startTime),
        endTime: new Date(endTime),
        maxParticipants,
        prizePool,
        status: 'UPCOMING',
        rules: { bracketType },
        challenges: {
          create: challengeIds?.map((challengeId: string, idx: number) => ({
            challengeId,
            order: idx,
            points: 100,
          })) || [],
        },
      },
    });

    res.status(201).json(tournament);
  } catch (error: any) {
    console.error('Error creating tournament:', error);
    res.status(500).json({ error: 'Failed to create tournament' });
  }
});

/**
 * POST /tournaments/:id/register
 * Register user for tournament
 */
router.post('/:id/register', authenticateJWT, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const userId = (req as any).user?.userId;

    const tournament = await prisma.tournament.findUnique({
      where: { id },
      include: {
        leaderboard: true,
      },
    });

    if (!tournament) {
      return res.status(404).json({ error: 'Tournament not found' });
    }

    if (tournament.status !== 'UPCOMING') {
      return res.status(400).json({ error: 'Registration closed' });
    }

    if (tournament.maxParticipants && tournament.leaderboard.length >= tournament.maxParticipants) {
      return res.status(400).json({ error: 'Tournament full' });
    }

    // Check if already registered
    const existing = tournament.leaderboard.find(e => e.userId === userId);
    if (existing) {
      return res.status(400).json({ error: 'Already registered' });
    }

    // Create leaderboard entry (registration)
    const entry = await prisma.leaderboardEntry.create({
      data: {
        tournamentId: id,
        userId,
        score: 0,
      },
    });

    res.status(201).json(entry);
  } catch (error: any) {
    console.error('Error registering for tournament:', error);
    res.status(500).json({ error: 'Failed to register' });
  }
});

/**
 * POST /tournaments/:id/start
 * Start tournament and generate bracket (admin only)
 */
router.post('/:id/start', authenticateJWT, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const userId = (req as any).user?.userId;

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user || (user.role !== UserRole.ADMIN && user.role !== UserRole.MODERATOR)) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const tournament = await prisma.tournament.findUnique({
      where: { id },
      include: {
        leaderboard: true,
      },
    });

    if (!tournament) {
      return res.status(404).json({ error: 'Tournament not found' });
    }

    if (tournament.status !== 'UPCOMING') {
      return res.status(400).json({ error: 'Tournament already started' });
    }

    if (tournament.leaderboard.length < 2) {
      return res.status(400).json({ error: 'Need at least 2 participants' });
    }

    // Fetch user data separately for participants
    const userIds = tournament.leaderboard.map(entry => entry.userId);
    const users = await prisma.user.findMany({
      where: { id: { in: userIds } },
      select: { id: true, username: true },
    });
    const userMap = new Map(users.map(u => [u.id, u]));

    // Generate bracket
    const participants: Participant[] = tournament.leaderboard.map((entry, idx) => ({
      id: entry.userId,
      name: userMap.get(entry.userId)?.username || `Player ${idx + 1}`,
      seed: idx + 1,
      metadata: { leaderboardEntryId: entry.id },
    }));

    const bracketType = (tournament.rules as any)?.bracketType || 'SINGLE_ELIMINATION';
    const bracket = TournamentBracketGenerator.generateBracket(participants, bracketType);

    // Update tournament
    await prisma.tournament.update({
      where: { id },
      data: {
        status: 'ACTIVE',
        rules: {
          ...(tournament.rules as any),
          bracket,
        },
      },
    });

    res.json({ 
      message: 'Tournament started',
      bracket,
    });
  } catch (error: any) {
    console.error('Error starting tournament:', error);
    res.status(500).json({ error: 'Failed to start tournament' });
  }
});

/**
 * GET /tournaments/:id/leaderboard
 * Get tournament standings
 */
router.get('/:id/leaderboard', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const leaderboardEntries = await prisma.leaderboardEntry.findMany({
      where: { tournamentId: id },
      orderBy: [
        { rank: 'asc' },
        { score: 'desc' },
      ],
    });

    // Fetch user data separately
    const userIds = leaderboardEntries.map(entry => entry.userId);
    const users = await prisma.user.findMany({
      where: { id: { in: userIds } },
      select: { id: true, username: true, avatar: true },
    });
    const userMap = new Map(users.map(u => [u.id, u]));

    const leaderboard = leaderboardEntries.map(entry => ({
      ...entry,
      user: userMap.get(entry.userId),
    }));

    res.json({ leaderboard });
  } catch (error: any) {
    console.error('Error fetching leaderboard:', error);
    res.status(500).json({ error: 'Failed to fetch leaderboard' });
  }
});

export default router;
