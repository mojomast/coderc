'use client'

/**
 * RegisterView - CPU Register Display Panel
 * 
 * Shows real-time state of:
 * - General purpose registers (A, B, C, D)
 * - Program Counter (PC)
 * - Stack Pointer (SP)
 * - Flags (Z, C, N, O, H)
 * - Cycle counter
 */

import React from 'react'
import { useSimulator } from '@/contexts/SimulatorProvider'

export function RegisterView() {
  const { cpuState } = useSimulator()

  if (!cpuState) {
    return (
      <div className="bg-crt-black border-2 border-retro-green p-4 rounded font-mono">
        <h3 className="text-retro-green font-bold mb-2">REGISTERS</h3>
        <p className="text-retro-amber text-sm">Initializing...</p>
      </div>
    )
  }

  const { registers, FLAGS, cycles, PC, SP } = cpuState

  const formatHex8 = (value: number) => `0x${value.toString(16).toUpperCase().padStart(2, '0')}`
  const formatHex16 = (value: number) => `0x${value.toString(16).toUpperCase().padStart(4, '0')}`
  const formatDec = (value: number) => value.toString().padStart(3, ' ')

  // Extract flag bits from FLAGS register
  const flags = {
    zero: (FLAGS & 0x01) !== 0,
    carry: (FLAGS & 0x02) !== 0,
    negative: (FLAGS & 0x04) !== 0,
    overflow: (FLAGS & 0x08) !== 0,
    halt: (FLAGS & 0x10) !== 0,
  }

  return (
    <div className="bg-crt-black border-2 border-retro-green p-4 rounded font-mono text-sm">
      <h3 className="text-retro-green font-bold mb-3 text-base">⚙️ REGISTERS</h3>

      {/* General Purpose Registers */}
      <div className="space-y-1 mb-3">
        <div className="flex justify-between items-center hover:bg-retro-green/10 px-2 py-1 rounded transition-colors">
          <span className="text-retro-amber font-bold">A:</span>
          <div className="flex gap-3">
            <span className="text-retro-green">{formatHex8(registers.A)}</span>
            <span className="text-gray-500">{formatDec(registers.A)}</span>
          </div>
        </div>

        <div className="flex justify-between items-center hover:bg-retro-green/10 px-2 py-1 rounded transition-colors">
          <span className="text-retro-amber font-bold">B:</span>
          <div className="flex gap-3">
            <span className="text-retro-green">{formatHex8(registers.B)}</span>
            <span className="text-gray-500">{formatDec(registers.B)}</span>
          </div>
        </div>

        <div className="flex justify-between items-center hover:bg-retro-green/10 px-2 py-1 rounded transition-colors">
          <span className="text-retro-amber font-bold">C:</span>
          <div className="flex gap-3">
            <span className="text-retro-green">{formatHex8(registers.C)}</span>
            <span className="text-gray-500">{formatDec(registers.C)}</span>
          </div>
        </div>

        <div className="flex justify-between items-center hover:bg-retro-green/10 px-2 py-1 rounded transition-colors">
          <span className="text-retro-amber font-bold">D:</span>
          <div className="flex gap-3">
            <span className="text-retro-green">{formatHex8(registers.D)}</span>
            <span className="text-gray-500">{formatDec(registers.D)}</span>
          </div>
        </div>
      </div>

      <div className="border-t border-retro-green/30 my-3" />

      {/* Special Registers */}
      <div className="space-y-1 mb-3">
        <div className="flex justify-between items-center hover:bg-retro-blue/10 px-2 py-1 rounded transition-colors">
          <span className="text-retro-blue font-bold">PC:</span>
          <span className="text-retro-green">{formatHex16(PC)}</span>
        </div>

        <div className="flex justify-between items-center hover:bg-retro-blue/10 px-2 py-1 rounded transition-colors">
          <span className="text-retro-blue font-bold">SP:</span>
          <span className="text-retro-green">{formatHex16(SP)}</span>
        </div>
      </div>

      <div className="border-t border-retro-green/30 my-3" />

      {/* Flags */}
      <div className="mb-3">
        <h4 className="text-retro-amber text-xs mb-2 font-bold">FLAGS</h4>
        <div className="grid grid-cols-5 gap-1">
          <FlagIndicator label="Z" active={flags.zero} tooltip="Zero" />
          <FlagIndicator label="C" active={flags.carry} tooltip="Carry" />
          <FlagIndicator label="N" active={flags.negative} tooltip="Negative" />
          <FlagIndicator label="O" active={flags.overflow} tooltip="Overflow" />
          <FlagIndicator label="H" active={flags.halt} tooltip="Halt" />
        </div>
      </div>

      <div className="border-t border-retro-green/30 my-3" />

      {/* Cycle Counter */}
      <div className="flex justify-between items-center bg-black/50 px-2 py-1 rounded">
        <span className="text-gray-400 text-xs">CYCLES:</span>
        <span className="text-retro-green font-bold">{cycles.toLocaleString()}</span>
      </div>
    </div>
  )
}

interface FlagIndicatorProps {
  label: string
  active: boolean
  tooltip?: string
}

function FlagIndicator({ label, active, tooltip }: FlagIndicatorProps) {
  return (
    <div
      className={`
        flex items-center justify-center 
        w-full aspect-square rounded
        text-xs font-bold
        transition-all duration-200
        ${active 
          ? 'bg-retro-green text-crt-black shadow-[0_0_10px_#00ff00]' 
          : 'bg-gray-800 text-gray-600'
        }
      `}
      title={tooltip}
    >
      {label}
    </div>
  )
}
