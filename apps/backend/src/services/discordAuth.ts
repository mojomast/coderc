import axios from 'axios'
import { PrismaClient, User, UserRole } from '@prisma/client'
import { generateToken } from '../utils/jwt.js'
import { logger } from '../utils/logger.js'

const prisma = new PrismaClient()

const DISCORD_CLIENT_ID = process.env.DISCORD_CLIENT_ID!
const DISCORD_CLIENT_SECRET = process.env.DISCORD_CLIENT_SECRET!
const DISCORD_REDIRECT_URI = process.env.DISCORD_REDIRECT_URI!

const DISCORD_API_ENDPOINT = 'https://discord.com/api/v10'
const DISCORD_OAUTH_ENDPOINT = 'https://discord.com/oauth2/authorize'
const DISCORD_TOKEN_ENDPOINT = 'https://discord.com/api/oauth2/token'

interface DiscordTokenResponse {
  access_token: string
  token_type: string
  expires_in: number
  refresh_token: string
  scope: string
}

interface DiscordUser {
  id: string
  username: string
  discriminator: string
  avatar: string | null
  email?: string
  verified?: boolean
}

/**
 * Generate Discord OAuth authorization URL
 */
export function getDiscordAuthURL(): string {
  const params = new URLSearchParams({
    client_id: DISCORD_CLIENT_ID,
    redirect_uri: DISCORD_REDIRECT_URI,
    response_type: 'code',
    scope: 'identify email',
  })

  return `${DISCORD_OAUTH_ENDPOINT}?${params.toString()}`
}

/**
 * Exchange authorization code for access token
 */
export async function exchangeCodeForToken(
  code: string
): Promise<DiscordTokenResponse> {
  try {
    const response = await axios.post<DiscordTokenResponse>(
      DISCORD_TOKEN_ENDPOINT,
      new URLSearchParams({
        client_id: DISCORD_CLIENT_ID,
        client_secret: DISCORD_CLIENT_SECRET,
        grant_type: 'authorization_code',
        code,
        redirect_uri: DISCORD_REDIRECT_URI,
      }),
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      }
    )

    return response.data
  } catch (error) {
    logger.error('Failed to exchange code for token:', error)
    throw new Error('Failed to authenticate with Discord')
  }
}

/**
 * Fetch Discord user information
 */
export async function getDiscordUser(
  accessToken: string
): Promise<DiscordUser> {
  try {
    const response = await axios.get<DiscordUser>(
      `${DISCORD_API_ENDPOINT}/users/@me`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    )

    return response.data
  } catch (error) {
    logger.error('Failed to fetch Discord user:', error)
    throw new Error('Failed to fetch user information from Discord')
  }
}

/**
 * Create or update user in database and generate JWT
 */
export async function authenticateDiscordUser(
  discordUser: DiscordUser
): Promise<{ user: User; token: string }> {
  try {
    // Check if user exists
    let user = await prisma.user.findUnique({
      where: { discordId: discordUser.id },
    })

    const avatarUrl = discordUser.avatar
      ? `https://cdn.discordapp.com/avatars/${discordUser.id}/${discordUser.avatar}.png`
      : null

    if (user) {
      // Update existing user
      user = await prisma.user.update({
        where: { discordId: discordUser.id },
        data: {
          username: discordUser.username,
          discriminator: discordUser.discriminator,
          avatar: avatarUrl,
          email: discordUser.email,
        },
      })

      logger.info(`User ${user.username} logged in`)
    } else {
      // Create new user
      user = await prisma.user.create({
        data: {
          discordId: discordUser.id,
          username: discordUser.username,
          discriminator: discordUser.discriminator,
          avatar: avatarUrl,
          email: discordUser.email,
          role: UserRole.USER,
        },
      })

      logger.info(`New user ${user.username} registered`)
    }

    // Generate JWT token
    const token = generateToken({
      userId: user.id,
      username: user.username,
      discordId: user.discordId,
    })

    return { user, token }
  } catch (error) {
    logger.error('Failed to authenticate Discord user:', error)
    throw new Error('Failed to create/update user')
  }
}

/**
 * Refresh Discord access token (for future use)
 */
export async function refreshDiscordToken(
  refreshToken: string
): Promise<DiscordTokenResponse> {
  try {
    const response = await axios.post<DiscordTokenResponse>(
      DISCORD_TOKEN_ENDPOINT,
      new URLSearchParams({
        client_id: DISCORD_CLIENT_ID,
        client_secret: DISCORD_CLIENT_SECRET,
        grant_type: 'refresh_token',
        refresh_token: refreshToken,
      }),
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      }
    )

    return response.data
  } catch (error) {
    logger.error('Failed to refresh Discord token:', error)
    throw new Error('Failed to refresh access token')
  }
}
