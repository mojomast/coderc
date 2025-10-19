import { Request, Response, NextFunction } from 'express'
import { logger } from '../utils/logger.js'

export class AppError extends Error {
  statusCode: number
  isOperational: boolean

  constructor(message: string, statusCode: number = 500) {
    super(message)
    this.statusCode = statusCode
    this.isOperational = true
    Error.captureStackTrace(this, this.constructor)
  }
}

export function errorHandler(
  err: Error | AppError,
  req: Request,
  res: Response,
  _next: NextFunction
) {
  if (err instanceof AppError) {
    logger.error(`AppError: ${err.message}`, { 
      statusCode: err.statusCode,
      path: req.path,
      method: req.method,
    })

    return res.status(err.statusCode).json({
      status: 'error',
      message: err.message,
    })
  }

  // Unknown errors
  logger.error('Unhandled error:', err)

  return res.status(500).json({
    status: 'error',
    message: 'Internal server error',
  })
}
