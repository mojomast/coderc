'use client'

/**
 * CRTDisplay - Retro CRT Monitor Emulation
 * 
 * Features:
 * - 320×240 pixel resolution
 * - Memory-mapped I/O (0xFF00-0xFFFF for display memory)
 * - Scanline effects
 * - Phosphor glow
 * - Subtle screen curvature
 * - 60 FPS rendering
 */

import React, { useRef, useEffect, useCallback } from 'react'
import { useSimulator } from '@/contexts/SimulatorProvider'

interface CRTDisplayProps {
  width?: number          // Display width in pixels (default: 320)
  height?: number         // Display height in pixels (default: 240)
  scale?: number          // Scaling factor for canvas (default: 2)
  scanlineIntensity?: number  // 0-1 (default: 0.2)
  glowIntensity?: number      // 0-1 (default: 0.3)
  curvature?: number          // 0-1 (default: 0.02)
  phosphorColor?: string      // CSS color (default: '#00FF00')
}

const DISPLAY_START = 0xFF00  // Display memory starts at 0xFF00
const DISPLAY_SIZE = 0x0100   // 256 bytes (0xFF00-0xFFFF)

export function CRTDisplay({
  width = 320,
  height = 240,
  scale = 2,
  scanlineIntensity = 0.2,
  glowIntensity = 0.3,
  curvature = 0.02,
  phosphorColor = '#00FF00'
}: CRTDisplayProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const animationFrameRef = useRef<number>(0)
  const { getMemoryRange, isRunning } = useSimulator()

  // Parse phosphor color to RGB
  const parseColor = useCallback((color: string): [number, number, number] => {
    const hex = color.replace('#', '')
    return [
      parseInt(hex.slice(0, 2), 16),
      parseInt(hex.slice(2, 4), 16),
      parseInt(hex.slice(4, 6), 16)
    ]
  }, [])

  const [r, g, b] = parseColor(phosphorColor)

  // Render display from memory
  const renderDisplay = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d', { alpha: false })
    if (!ctx) return

    // Read display memory
    const displayMemory = getMemoryRange(DISPLAY_START, DISPLAY_SIZE)

    // Clear canvas with CRT black
    ctx.fillStyle = '#0a0a0a'
    ctx.fillRect(0, 0, width * scale, height * scale)

    // Create image data for pixel drawing
    const imageData = ctx.createImageData(width * scale, height * scale)
    const data = imageData.data

    // Render pixels from memory
    // Each byte represents 8 horizontal pixels (bit-mapped)
    let memIndex = 0
    for (let y = 0; y < height && memIndex < DISPLAY_SIZE; y++) {
      for (let x = 0; x < width; x += 8) {
        if (memIndex >= DISPLAY_SIZE) break

        const byte = displayMemory[memIndex++]
        
        // Draw 8 pixels from this byte
        for (let bit = 0; bit < 8; bit++) {
          const pixelX = x + bit
          if (pixelX >= width) continue

          const isOn = (byte & (1 << (7 - bit))) !== 0

          if (isOn) {
            // Draw scaled pixel with glow
            for (let sy = 0; sy < scale; sy++) {
              for (let sx = 0; sx < scale; sx++) {
                const index = ((y * scale + sy) * width * scale + (pixelX * scale + sx)) * 4
                
                // Base color
                data[index] = r
                data[index + 1] = g
                data[index + 2] = b
                data[index + 3] = 255

                // Add glow to surrounding pixels
                if (glowIntensity > 0) {
                  const glowOffsets = [
                    [-1, 0], [1, 0], [0, -1], [0, 1],  // Adjacent
                    [-1, -1], [-1, 1], [1, -1], [1, 1] // Diagonal
                  ]
                  
                  for (const [dx, dy] of glowOffsets) {
                    const gx = pixelX * scale + sx + dx
                    const gy = y * scale + sy + dy
                    if (gx >= 0 && gx < width * scale && gy >= 0 && gy < height * scale) {
                      const gIndex = (gy * width * scale + gx) * 4
                      data[gIndex] = Math.min(255, data[gIndex] + r * glowIntensity)
                      data[gIndex + 1] = Math.min(255, data[gIndex + 1] + g * glowIntensity)
                      data[gIndex + 2] = Math.min(255, data[gIndex + 2] + b * glowIntensity)
                      data[gIndex + 3] = 255
                    }
                  }
                }
              }
            }
          }
        }
      }
    }

    // Put pixels on canvas
    ctx.putImageData(imageData, 0, 0)

    // Apply scanline effect
    if (scanlineIntensity > 0) {
      ctx.fillStyle = `rgba(0, 0, 0, ${scanlineIntensity})`
      for (let y = 0; y < height * scale; y += 2) {
        ctx.fillRect(0, y, width * scale, 1)
      }
    }

    // Add subtle vignette
    const gradient = ctx.createRadialGradient(
      width * scale / 2, height * scale / 2, 0,
      width * scale / 2, height * scale / 2, width * scale / 2
    )
    gradient.addColorStop(0, 'rgba(0, 0, 0, 0)')
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0.3)')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, width * scale, height * scale)

  }, [width, height, scale, r, g, b, glowIntensity, scanlineIntensity, getMemoryRange])

  // Animation loop
  useEffect(() => {
    const animate = () => {
      renderDisplay()
      animationFrameRef.current = requestAnimationFrame(animate)
    }

    animate()

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current)
      }
    }
  }, [renderDisplay])

  return (
    <div className="crt-container relative">
      <div 
        className="crt-screen-wrapper rounded-lg overflow-hidden border-4 border-retro-green"
        style={{
          boxShadow: `0 0 40px rgba(${r}, ${g}, ${b}, 0.4)`,
          filter: curvature > 0 ? `perspective(${1000 / curvature}px) rotateX(0deg)` : 'none',
        }}
      >
        <canvas
          ref={canvasRef}
          width={width * scale}
          height={height * scale}
          className="pixel-art"
          style={{
            width: `${width * scale}px`,
            height: `${height * scale}px`,
            imageRendering: 'pixelated',
          }}
        />
        
        {/* Scanline overlay */}
        <div 
          className="absolute inset-0 pointer-events-none animate-scanline"
          style={{
            background: 'linear-gradient(to bottom, transparent 50%, rgba(0, 0, 0, 0.1) 50%)',
            backgroundSize: '100% 4px',
          }}
        />
        
        {/* Glow overlay */}
        <div 
          className="absolute inset-0 pointer-events-none"
          style={{
            boxShadow: `inset 0 0 100px rgba(${r}, ${g}, ${b}, ${glowIntensity})`,
          }}
        />
      </div>

      {/* Status indicator */}
      <div className="absolute top-2 right-2 flex items-center gap-2 bg-black/70 px-3 py-1 rounded">
        <div 
          className={`w-2 h-2 rounded-full ${isRunning ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`}
        />
        <span className="text-xs font-mono text-retro-green">
          {isRunning ? 'RUNNING' : 'STOPPED'}
        </span>
      </div>
    </div>
  )
}
