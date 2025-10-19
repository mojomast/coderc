import { Request, Response, NextFunction } from 'express'
import { verifyToken, TokenPayload } from '../utils/jwt.js'
import { AppError } from './errorHandler.js'

declare global {
  namespace Express {
    interface Request {
      user?: TokenPayload
    }
  }
}

export function authenticate(req: Request, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError('No authentication token provided', 401)
    }

    const token = authHeader.substring(7)
    const decoded = verifyToken(token)
    
    req.user = decoded
    next()
  } catch (error) {
    next(new AppError('Invalid or expired token', 401))
  }
}

// Alias for backward compatibility
export const authenticateJWT = authenticate
