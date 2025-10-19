'use client'

/**
 * MemoryView - Memory Hex Editor
 * 
 * Features:
 * - Hex dump display
 * - Scrollable 64KB memory space
 * - Highlighted PC and SP addresses
 * - ASCII representation
 * - Address jump functionality
 */

import React, { useState, useMemo } from 'react'
import { useSimulator } from '@/contexts/SimulatorProvider'

interface MemoryViewProps {
  bytesPerRow?: number
  rowsToShow?: number
}

export function MemoryView({ bytesPerRow = 16, rowsToShow = 16 }: MemoryViewProps) {
  const { memory, cpuState } = useSimulator()
  const [baseAddress, setBaseAddress] = useState(0)
  const [jumpAddress, setJumpAddress] = useState('')

  const pc = cpuState?.PC ?? 0
  const sp = cpuState?.SP ?? 0xFFFF

  const handleJump = (e: React.FormEvent) => {
    e.preventDefault()
    const addr = parseInt(jumpAddress.replace(/^0x/, ''), 16)
    if (!isNaN(addr) && addr >= 0 && addr < 65536) {
      setBaseAddress(Math.floor(addr / bytesPerRow) * bytesPerRow)
    }
    setJumpAddress('')
  }

  const handleScroll = (delta: number) => {
    const newBase = baseAddress + delta * bytesPerRow
    setBaseAddress(Math.max(0, Math.min(65536 - rowsToShow * bytesPerRow, newBase)))
  }

  const rows = useMemo(() => {
    if (!memory) return []
    
    const result = []
    for (let i = 0; i < rowsToShow; i++) {
      const addr = baseAddress + i * bytesPerRow
      if (addr >= 65536) break
      
      const bytes = []
      const ascii = []
      
      for (let j = 0; j < bytesPerRow; j++) {
        const byteAddr = addr + j
        if (byteAddr < 65536) {
          const byte = memory[byteAddr]
          bytes.push(byte)
          // ASCII representation (printable characters only)
          ascii.push(byte >= 32 && byte <= 126 ? String.fromCharCode(byte) : '.')
        } else {
          bytes.push(null)
          ascii.push(' ')
        }
      }
      
      result.push({ addr, bytes, ascii: ascii.join('') })
    }
    return result
  }, [memory, baseAddress, bytesPerRow, rowsToShow])

  const formatAddr = (addr: number) => `0x${addr.toString(16).toUpperCase().padStart(4, '0')}`

  return (
    <div className="bg-crt-black border-2 border-retro-green p-4 rounded font-mono text-xs">
      <div className="flex justify-between items-center mb-3">
        <h3 className="text-retro-green font-bold text-sm">💾 MEMORY</h3>
        
        {/* Jump to address */}
        <form onSubmit={handleJump} className="flex gap-2">
          <input
            type="text"
            value={jumpAddress}
            onChange={(e) => setJumpAddress(e.target.value)}
            placeholder="Jump to 0x..."
            className="bg-black border border-retro-green/50 text-retro-green px-2 py-1 w-28 focus:outline-none focus:border-retro-green"
          />
          <button
            type="submit"
            className="bg-retro-green/20 border border-retro-green text-retro-green px-3 py-1 hover:bg-retro-green/30 transition-colors"
          >
            GO
          </button>
        </form>
      </div>

      {/* Scroll controls */}
      <div className="flex justify-between mb-2">
        <button
          onClick={() => handleScroll(-1)}
          disabled={baseAddress === 0}
          className="text-retro-amber hover:text-retro-green disabled:text-gray-600 disabled:cursor-not-allowed"
        >
          ▲ UP
        </button>
        <span className="text-gray-500">{formatAddr(baseAddress)}</span>
        <button
          onClick={() => handleScroll(1)}
          disabled={baseAddress >= 65536 - rowsToShow * bytesPerRow}
          className="text-retro-amber hover:text-retro-green disabled:text-gray-600 disabled:cursor-not-allowed"
        >
          ▼ DOWN
        </button>
      </div>

      {/* Memory dump */}
      <div className="bg-black/50 p-2 rounded overflow-x-auto">
        {/* Header */}
        <div className="flex gap-2 mb-1 text-gray-600">
          <span className="w-16">ADDR</span>
          <span className="flex-1">BYTES</span>
          <span className="w-16">ASCII</span>
        </div>

        {/* Rows */}
        {rows.map(({ addr, bytes, ascii }) => (
          <div key={addr} className="flex gap-2 hover:bg-retro-green/5 transition-colors">
            <span className="w-16 text-retro-blue">{formatAddr(addr)}</span>
            
            {/* Byte display */}
            <div className="flex-1 flex gap-1">
              {bytes.map((byte, idx) => {
                const byteAddr = addr + idx
                const isPc = byteAddr === pc
                const isSp = byteAddr === sp
                
                return (
                  <span
                    key={idx}
                    className={`
                      w-5 text-center
                      ${byte === null ? 'text-gray-800' : 'text-retro-green'}
                      ${isPc ? 'bg-retro-blue/30 text-retro-blue font-bold' : ''}
                      ${isSp ? 'bg-retro-amber/30 text-retro-amber font-bold' : ''}
                    `}
                    title={
                      isPc ? `PC: ${formatAddr(byteAddr)}` :
                      isSp ? `SP: ${formatAddr(byteAddr)}` :
                      undefined
                    }
                  >
                    {byte !== null ? byte.toString(16).toUpperCase().padStart(2, '0') : '--'}
                  </span>
                )
              })}
            </div>

            {/* ASCII display */}
            <span className="w-16 text-gray-500">{ascii}</span>
          </div>
        ))}
      </div>

      {/* Legend */}
      <div className="flex gap-4 mt-3 text-xs">
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 bg-retro-blue/30" />
          <span className="text-gray-500">PC</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 bg-retro-amber/30" />
          <span className="text-gray-500">SP</span>
        </div>
      </div>
    </div>
  )
}
