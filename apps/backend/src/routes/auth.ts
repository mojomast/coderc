import { Router } from 'express'
import { logger } from '../utils/logger.js'
import { authenticate } from '../middleware/auth.js'
import { AppError } from '../middleware/errorHandler.js'
import {
  exchangeCodeForToken,
  getDiscordUser,
  authenticateDiscordUser,
  getDiscordAuthURL,
} from '../services/discordAuth.js'

const router = Router()

// Get Discord OAuth authorization URL
router.get('/discord', (req, res) => {
  const authURL = getDiscordAuthURL()
  res.json({ url: authURL })
})

// Discord OAuth callback endpoint
router.get('/discord/callback', async (req, res) => {
  try {
    const { code } = req.query

    if (!code || typeof code !== 'string') {
      throw new AppError('Authorization code is required', 400)
    }

    // Exchange code for access token
    const tokenData = await exchangeCodeForToken(code)

    // Fetch Discord user information
    const discordUser = await getDiscordUser(tokenData.access_token)

    // Create/update user and generate JWT
    const { user, token } = await authenticateDiscordUser(discordUser)

    // In production, you might want to redirect to frontend with token
    // For now, return JSON response
    res.json({
      success: true,
      token,
      user: {
        id: user.id,
        username: user.username,
        avatar: user.avatar,
        role: user.role,
      },
    })
  } catch (error) {
    logger.error('Discord auth error:', error)
    res.status(500).json({ 
      error: 'Authentication failed',
      message: error instanceof Error ? error.message : 'Unknown error'
    })
  }
})

// Logout endpoint
router.post('/logout', authenticate, (req, res) => {
  // In a more complete implementation, you might:
  // - Invalidate refresh tokens
  // - Clear Redis session data
  // - Add JWT to blacklist
  res.json({ 
    success: true,
    message: 'Logged out successfully' 
  })
})

// Verify token endpoint
router.get('/verify', authenticate, (req, res) => {
  res.json({ 
    valid: true,
    user: req.user
  })
})

export default router
