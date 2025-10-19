/**
 * Challenge API Routes
 * 
 * Endpoints:
 * - GET    /challenges          - List all challenges
 * - GET    /challenges/:id      - Get challenge details
 * - POST   /challenges          - Create new challenge (admin only)
 * - PUT    /challenges/:id      - Update challenge (admin only)
 * - DELETE /challenges/:id      - Delete challenge (admin only)
 * - POST   /challenges/:id/submit - Submit solution
 * - GET    /challenges/:id/submissions - Get user's submissions
 * - GET    /challenges/:id/leaderboard - Get challenge leaderboard
 */

import { Router, Request, Response } from 'express';
import { PrismaClient, Difficulty, UserRole } from '@prisma/client';
import { ChallengeGrader, TestCase, GradingConstraints } from '../services/ChallengeGrader';
import { authenticateJWT } from '../middleware/auth';

const router = Router();
const prisma = new PrismaClient();

/**
 * GET /challenges
 * List all published challenges with filters
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    const { 
      difficulty, 
      category, 
      featured, 
      page = '1', 
      limit = '20' 
    } = req.query;

    const where: any = { published: true };
    
    if (difficulty) where.difficulty = difficulty as Difficulty;
    if (category) where.category = category as string;
    if (featured === 'true') where.featured = true;

    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const skip = (pageNum - 1) * limitNum;

    const [challenges, total] = await Promise.all([
      prisma.challenge.findMany({
        where,
        skip,
        take: limitNum,
        orderBy: [
          { featured: 'desc' },
          { createdAt: 'desc' },
        ],
        select: {
          id: true,
          title: true,
          description: true,
          difficulty: true,
          category: true,
          points: true,
          featured: true,
          _count: {
            select: { submissions: true },
          },
        },
      }),
      prisma.challenge.count({ where }),
    ]);

    res.json({
      challenges,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (error: any) {
    console.error('Error fetching challenges:', error);
    res.status(500).json({ error: 'Failed to fetch challenges' });
  }
});

/**
 * GET /challenges/:id
 * Get challenge details (without test case solutions)
 */
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const challenge = await prisma.challenge.findUnique({
      where: { id },
      include: {
        _count: {
          select: { 
            submissions: true,
          },
        },
      },
    });

    if (!challenge) {
      return res.status(404).json({ error: 'Challenge not found' });
    }

    // Don't expose full test cases to clients (only show inputs, not expected outputs)
    const testCases = (challenge.testCases as any[]).map((tc: TestCase) => ({
      id: tc.id,
      description: tc.description,
      input: tc.input,
      // Do not expose expected output
    }));

    res.json({
      ...challenge,
      testCases,
    });
  } catch (error: any) {
    console.error('Error fetching challenge:', error);
    res.status(500).json({ error: 'Failed to fetch challenge' });
  }
});

/**
 * POST /challenges
 * Create new challenge (admin only)
 */
router.post('/', authenticateJWT, async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.userId;
    
    // Check admin role
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user || (user.role !== UserRole.ADMIN && user.role !== UserRole.MODERATOR)) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const {
      title,
      description,
      difficulty,
      category,
      testCases,
      constraints,
      points,
      featured,
      published,
    } = req.body;

    const challenge = await prisma.challenge.create({
      data: {
        title,
        description,
        difficulty,
        category,
        testCases,
        constraints,
        points: points || 100,
        featured: featured || false,
        published: published || false,
      },
    });

    res.status(201).json(challenge);
  } catch (error: any) {
    console.error('Error creating challenge:', error);
    res.status(500).json({ error: 'Failed to create challenge' });
  }
});

/**
 * PUT /challenges/:id
 * Update challenge (admin only)
 */
router.put('/:id', authenticateJWT, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const userId = (req as any).user?.userId;
    
    // Check admin role
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user || (user.role !== UserRole.ADMIN && user.role !== UserRole.MODERATOR)) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const updateData = req.body;

    const challenge = await prisma.challenge.update({
      where: { id },
      data: updateData,
    });

    res.json(challenge);
  } catch (error: any) {
    console.error('Error updating challenge:', error);
    res.status(500).json({ error: 'Failed to update challenge' });
  }
});

/**
 * DELETE /challenges/:id
 * Delete challenge (admin only)
 */
router.delete('/:id', authenticateJWT, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const userId = (req as any).user?.userId;
    
    // Check admin role
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user || user.role !== UserRole.ADMIN) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    await prisma.challenge.delete({ where: { id } });

    res.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting challenge:', error);
    res.status(500).json({ error: 'Failed to delete challenge' });
  }
});

/**
 * POST /challenges/:id/submit
 * Submit solution for grading
 */
router.post('/:id/submit', authenticateJWT, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const userId = (req as any).user?.userId;
    const { code } = req.body;

    if (!code || typeof code !== 'string') {
      return res.status(400).json({ error: 'Code is required' });
    }

    // Get challenge
    const challenge = await prisma.challenge.findUnique({
      where: { id },
    });

    if (!challenge || !challenge.published) {
      return res.status(404).json({ error: 'Challenge not found' });
    }

    // Create submission record
    const submission = await prisma.challengeSubmission.create({
      data: {
        challengeId: id,
        userId,
        code,
        language: 'assembly',
        status: 'PENDING',
      },
    });

    // Grade in background (async)
    setImmediate(async () => {
      try {
        const testCases = (Array.isArray(challenge.testCases) ? challenge.testCases : []) as unknown as TestCase[];
        const constraints = (challenge.constraints as GradingConstraints) || {};

        const result = await ChallengeGrader.gradeSubmission(code, testCases, constraints);

        // Update submission with results
        await prisma.challengeSubmission.update({
          where: { id: submission.id },
          data: {
            status: result.status,
            score: result.score,
            executionTime: result.executionTime,
            memoryUsed: result.memoryUsed,
            result: result as any,
          },
        });

        // Award points if accepted
        if (result.status === 'ACCEPTED') {
          // Check if this is the first accepted submission for this challenge
          const previousAccepted = await prisma.challengeSubmission.findFirst({
            where: {
              challengeId: id,
              userId,
              status: 'ACCEPTED',
              id: { not: submission.id },
            },
          });

          // Only award points for first completion
          if (!previousAccepted) {
            // TODO: Update user score/XP in Phase 6
            console.log(`User ${userId} completed challenge ${id} - award ${challenge.points} points`);
          }
        }
      } catch (gradingError) {
        console.error('Error grading submission:', gradingError);
        await prisma.challengeSubmission.update({
          where: { id: submission.id },
          data: {
            status: 'RUNTIME_ERROR',
            result: { error: 'Grading failed' } as any,
          },
        });
      }
    });

    // Return submission immediately (grading happens async)
    res.status(202).json({
      submissionId: submission.id,
      status: 'PENDING',
      message: 'Submission received and queued for grading',
    });
  } catch (error: any) {
    console.error('Error submitting solution:', error);
    res.status(500).json({ error: 'Failed to submit solution' });
  }
});

/**
 * GET /challenges/:id/submissions
 * Get user's submissions for a challenge
 */
router.get('/:id/submissions', authenticateJWT, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const userId = (req as any).user?.userId;

    const submissions = await prisma.challengeSubmission.findMany({
      where: {
        challengeId: id,
        userId,
      },
      orderBy: { submittedAt: 'desc' },
      select: {
        id: true,
        status: true,
        score: true,
        executionTime: true,
        memoryUsed: true,
        submittedAt: true,
        result: true,
      },
    });

    res.json({ submissions });
  } catch (error: any) {
    console.error('Error fetching submissions:', error);
    res.status(500).json({ error: 'Failed to fetch submissions' });
  }
});

/**
 * GET /challenges/:id/leaderboard
 * Get challenge leaderboard (top submissions)
 */
router.get('/:id/leaderboard', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { limit = '50' } = req.query;

    const topSubmissions = await prisma.challengeSubmission.findMany({
      where: {
        challengeId: id,
        status: 'ACCEPTED',
      },
      orderBy: [
        { score: 'desc' },
        { executionTime: 'asc' },
      ],
      take: parseInt(limit as string),
      distinct: ['userId'],
      include: {
        user: {
          select: {
            id: true,
            username: true,
            avatar: true,
          },
        },
      },
    });

    res.json({ leaderboard: topSubmissions });
  } catch (error: any) {
    console.error('Error fetching leaderboard:', error);
    res.status(500).json({ error: 'Failed to fetch leaderboard' });
  }
});

export default router;
