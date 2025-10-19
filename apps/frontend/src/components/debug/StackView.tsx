'use client'

/**
 * StackView - Stack Visualization
 * 
 * Displays the stack memory region (0xFEFF downward) with:
 * - Current SP position
 * - Stack contents in hex
 * - Growth direction indicator
 * - Overflow detection
 */

import React, { useMemo } from 'react'
import { useSimulator } from '@/contexts/SimulatorProvider'

const STACK_TOP = 0xFFFF
const STACK_SIZE = 32 // Show 32 stack entries

export function StackView() {
  const { memory, cpuState } = useSimulator()
  
  const sp = cpuState?.SP ?? STACK_TOP

  const stackEntries = useMemo(() => {
    if (!memory) return []
    
    const entries = []
    for (let i = 0; i < STACK_SIZE; i++) {
      const addr = STACK_TOP - i
      const value = memory[addr]
      const isCurrent = addr === sp
      const isEmpty = addr > sp // Above SP is considered empty
      
      entries.push({ addr, value, isCurrent, isEmpty })
    }
    return entries
  }, [memory, sp])

  const stackDepth = STACK_TOP - sp
  const stackUsagePercent = (stackDepth / 256) * 100

  const formatAddr = (addr: number) => `0x${addr.toString(16).toUpperCase().padStart(4, '0')}`
  const formatByte = (byte: number) => byte.toString(16).toUpperCase().padStart(2, '0')

  return (
    <div className="bg-crt-black border-2 border-retro-green p-4 rounded font-mono text-xs">
      <div className="flex justify-between items-center mb-3">
        <h3 className="text-retro-green font-bold text-sm">📚 STACK</h3>
        <div className="text-right">
          <div className="text-retro-blue text-xs">SP: {formatAddr(sp)}</div>
          <div className="text-gray-500 text-xs">
            Depth: {stackDepth} / 256
          </div>
        </div>
      </div>

      {/* Stack usage bar */}
      <div className="mb-3">
        <div className="w-full h-2 bg-gray-800 rounded overflow-hidden">
          <div 
            className={`h-full transition-all duration-300 ${
              stackUsagePercent > 90 ? 'bg-red-500' :
              stackUsagePercent > 70 ? 'bg-retro-amber' :
              'bg-retro-green'
            }`}
            style={{ width: `${stackUsagePercent}%` }}
          />
        </div>
        <div className="text-gray-500 text-xs mt-1 text-center">
          {stackUsagePercent.toFixed(1)}% used
        </div>
      </div>

      {/* Stack entries */}
      <div className="bg-black/50 p-2 rounded max-h-96 overflow-y-auto">
        {/* Header */}
        <div className="flex gap-2 mb-1 text-gray-600 sticky top-0 bg-black/90">
          <span className="w-16">ADDR</span>
          <span className="w-12">VALUE</span>
          <span className="flex-1">STATUS</span>
        </div>

        {/* Stack entries */}
        {stackEntries.map(({ addr, value, isCurrent, isEmpty }) => (
          <div 
            key={addr}
            className={`
              flex gap-2 py-0.5 transition-colors
              ${isCurrent ? 'bg-retro-amber/20 border-l-2 border-retro-amber' : ''}
              ${!isEmpty && !isCurrent ? 'hover:bg-retro-green/5' : ''}
              ${isEmpty ? 'opacity-40' : ''}
            `}
          >
            <span className={`w-16 ${isCurrent ? 'text-retro-amber font-bold' : 'text-retro-blue'}`}>
              {formatAddr(addr)}
            </span>
            
            <span className={`w-12 ${isEmpty ? 'text-gray-700' : 'text-retro-green'}`}>
              {formatByte(value)}
            </span>
            
            <span className="flex-1 text-gray-500">
              {isCurrent && (
                <span className="text-retro-amber">← SP</span>
              )}
              {addr === STACK_TOP && (
                <span className="text-gray-600">← TOP</span>
              )}
              {isEmpty && !isCurrent && addr !== STACK_TOP && (
                <span className="text-gray-700">empty</span>
              )}
            </span>
          </div>
        ))}
      </div>

      {/* Warning if stack is getting full */}
      {stackUsagePercent > 90 && (
        <div className="mt-3 bg-red-900/30 border border-red-500 text-red-400 px-3 py-2 rounded text-xs">
          ⚠️ WARNING: Stack nearly full!
        </div>
      )}

      {/* Growth direction indicator */}
      <div className="mt-3 flex items-center justify-center gap-2 text-gray-500 text-xs">
        <span>0xFFFF</span>
        <span>↓ Stack grows downward ↓</span>
        <span>0x0000</span>
      </div>
    </div>
  )
}
