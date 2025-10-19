import { Router, Request, Response } from 'express'
import { authenticate } from '../middleware/auth.js'
import { PrismaClient } from '@prisma/client'

const router = Router()
const prisma = new PrismaClient()

// Get current user
router.get('/me', authenticate, (req, res) => {
  res.json({ user: req.user })
})

// Get user by ID
router.get('/:userId', authenticate, async (req, res) => {
  // TODO: Implement user lookup from database
  res.json({ message: 'User lookup not yet implemented' })
})

/**
 * POST /api/users/:userId/follow
 * Follow a user
 */
router.post('/:userId/follow', authenticate, async (req: Request, res: Response) => {
  try {
    const { userId } = req.params
    const currentUserId = (req as any).user?.id

    if (!currentUserId) {
      return res.status(401).json({ error: 'Not authenticated' })
    }

    if (userId === currentUserId) {
      return res.status(400).json({ error: 'Cannot follow yourself' })
    }

    // Check if user exists
    const userToFollow = await prisma.user.findUnique({
      where: { id: userId },
    })

    if (!userToFollow) {
      return res.status(404).json({ error: 'User not found' })
    }

    // Check if already following
    const existingFollow = await prisma.userFollow.findUnique({
      where: {
        followerId_followingId: {
          followerId: currentUserId,
          followingId: userId,
        },
      },
    })

    if (existingFollow) {
      return res.status(400).json({ error: 'Already following this user' })
    }

    // Create follow relationship
    const follow = await prisma.userFollow.create({
      data: {
        followerId: currentUserId,
        followingId: userId,
      },
    })

    res.json({ success: true, follow })
  } catch (error: any) {
    console.error('Error following user:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
})

/**
 * DELETE /api/users/:userId/follow
 * Unfollow a user
 */
router.delete('/:userId/follow', authenticate, async (req: Request, res: Response) => {
  try {
    const { userId } = req.params
    const currentUserId = (req as any).user?.id

    if (!currentUserId) {
      return res.status(401).json({ error: 'Not authenticated' })
    }

    // Delete follow relationship
    const result = await prisma.userFollow.deleteMany({
      where: {
        followerId: currentUserId,
        followingId: userId,
      },
    })

    if (result.count === 0) {
      return res.status(404).json({ error: 'Not following this user' })
    }

    res.json({ success: true })
  } catch (error: any) {
    console.error('Error unfollowing user:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
})

/**
 * GET /api/users/search
 * Search users by username
 */
router.get('/search', async (req: Request, res: Response) => {
  try {
    const { q } = req.query

    if (!q || typeof q !== 'string') {
      return res.status(400).json({ error: 'Query parameter required' })
    }

    const users = await prisma.user.findMany({
      where: {
        username: {
          contains: q,
          mode: 'insensitive',
        },
      },
      select: {
        id: true,
        username: true,
        avatar: true,
        elo: true,
        _count: {
          select: {
            followers: true,
          },
        },
      },
      take: 10,
      orderBy: {
        elo: 'desc',
      },
    })

    res.json({ users })
  } catch (error: any) {
    console.error('Error searching users:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
})

export default router
