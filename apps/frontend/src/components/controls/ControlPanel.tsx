'use client'

/**
 * ControlPanel - Main Execution Controls
 * 
 * Features:
 * - Run/Pause/Step/Reset buttons
 * - Clock speed slider (1 Hz - 1 MHz)
 * - Program loader with assembler
 * - Status indicators
 */

import React, { useState } from 'react'
import { useSimulator } from '@/contexts/SimulatorProvider'
import { Assembler } from '@codercolossusussy/simulator'

export function ControlPanel() {
  const { 
    isRunning, 
    isHalted, 
    clockSpeed, 
    cpuState,
    step, 
    run, 
    pause, 
    reset, 
    loadProgram,
    setClockSpeed 
  } = useSimulator()

  const [showProgramLoader, setShowProgramLoader] = useState(false)
  const [programSource, setProgramSource] = useState(DEFAULT_PROGRAM)
  const [assemblyError, setAssemblyError] = useState('')

  const handleLoadProgram = () => {
    try {
      const assembler = new Assembler()
      const result = assembler.assemble(programSource)
      loadProgram(result.bytecode)
      setAssemblyError('')
      setShowProgramLoader(false)
    } catch (err) {
      setAssemblyError(err instanceof Error ? err.message : 'Assembly failed')
    }
  }

  const handleSpeedChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const speed = parseInt(e.target.value)
    setClockSpeed(speed)
  }

  const formatSpeed = (hz: number): string => {
    if (hz >= 1000000) return `${(hz / 1000000).toFixed(1)} MHz`
    if (hz >= 1000) return `${(hz / 1000).toFixed(1)} kHz`
    return `${hz} Hz`
  }

  return (
    <div className="bg-crt-black border-2 border-retro-green p-4 rounded font-mono">
      <h3 className="text-retro-green font-bold mb-4 text-base">🎮 CONTROL PANEL</h3>

      {/* Main controls */}
      <div className="grid grid-cols-2 gap-2 mb-4">
        <button
          onClick={isRunning ? pause : run}
          disabled={isHalted}
          className={`
            px-4 py-3 font-bold text-sm transition-all
            ${isRunning 
              ? 'bg-retro-amber text-crt-black hover:bg-retro-amber/80' 
              : 'bg-retro-green text-crt-black hover:bg-retro-green/80'
            }
            disabled:bg-gray-700 disabled:text-gray-500 disabled:cursor-not-allowed
          `}
        >
          {isRunning ? '⏸ PAUSE' : '▶ RUN'}
        </button>

        <button
          onClick={step}
          disabled={isRunning || isHalted}
          className="
            px-4 py-3 font-bold text-sm
            bg-retro-blue text-crt-black
            hover:bg-retro-blue/80
            disabled:bg-gray-700 disabled:text-gray-500 disabled:cursor-not-allowed
            transition-all
          "
        >
          ⏭ STEP
        </button>

        <button
          onClick={reset}
          className="
            px-4 py-3 font-bold text-sm
            border-2 border-red-500 text-red-500
            hover:bg-red-500/20
            transition-all
          "
        >
          🔄 RESET
        </button>

        <button
          onClick={() => setShowProgramLoader(true)}
          className="
            px-4 py-3 font-bold text-sm
            border-2 border-retro-green text-retro-green
            hover:bg-retro-green/20
            transition-all
          "
        >
          📝 LOAD
        </button>
      </div>

      {/* Clock speed control */}
      <div className="mb-4 p-3 bg-black/50 rounded">
        <div className="flex justify-between items-center mb-2">
          <label className="text-retro-amber text-xs font-bold">CLOCK SPEED</label>
          <span className="text-retro-green text-sm">{formatSpeed(clockSpeed)}</span>
        </div>
        <input
          type="range"
          min="1"
          max="1000000"
          step="1"
          value={clockSpeed}
          onChange={handleSpeedChange}
          className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-retro-green"
        />
        <div className="flex justify-between text-xs text-gray-500 mt-1">
          <span>1 Hz</span>
          <span>1 kHz</span>
          <span>1 MHz</span>
        </div>
      </div>

      {/* Status display */}
      <div className="p-3 bg-black/50 rounded space-y-1 text-xs">
        <div className="flex justify-between">
          <span className="text-gray-400">Status:</span>
          <span className={isHalted ? 'text-red-500' : isRunning ? 'text-green-500' : 'text-retro-amber'}>
            {isHalted ? 'HALTED' : isRunning ? 'RUNNING' : 'STOPPED'}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-400">Instructions:</span>
          <span className="text-retro-green">{cpuState?.cycles.toLocaleString() ?? 0}</span>
        </div>
      </div>

      {/* Program Loader Modal */}
      {showProgramLoader && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="bg-crt-black border-2 border-retro-green rounded p-6 max-w-2xl w-full max-h-[80vh] overflow-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-retro-green font-bold text-lg">LOAD PROGRAM</h3>
              <button
                onClick={() => {
                  setShowProgramLoader(false)
                  setAssemblyError('')
                }}
                className="text-retro-amber hover:text-red-500 text-2xl"
              >
                ×
              </button>
            </div>

            <textarea
              value={programSource}
              onChange={(e) => setProgramSource(e.target.value)}
              className="
                w-full h-64 p-3 
                bg-black border border-retro-green/50 
                text-retro-green font-mono text-sm
                focus:outline-none focus:border-retro-green
                resize-none
              "
              placeholder="Enter assembly code..."
              spellCheck={false}
            />

            {assemblyError && (
              <div className="mt-3 p-3 bg-red-900/30 border border-red-500 text-red-400 text-xs">
                <strong>Error:</strong> {assemblyError}
              </div>
            )}

            <div className="flex gap-2 mt-4">
              <button
                onClick={handleLoadProgram}
                className="
                  flex-1 px-4 py-3 font-bold
                  bg-retro-green text-crt-black
                  hover:bg-retro-green/80
                  transition-all
                "
              >
                ASSEMBLE & LOAD
              </button>
              <button
                onClick={() => {
                  setShowProgramLoader(false)
                  setAssemblyError('')
                }}
                className="
                  px-4 py-3 font-bold
                  border-2 border-retro-amber text-retro-amber
                  hover:bg-retro-amber/20
                  transition-all
                "
              >
                CANCEL
              </button>
            </div>

            {/* Quick examples */}
            <div className="mt-4 pt-4 border-t border-retro-green/30">
              <p className="text-gray-400 text-xs mb-2">Quick examples:</p>
              <div className="flex gap-2 flex-wrap">
                <button
                  onClick={() => setProgramSource(DEFAULT_PROGRAM)}
                  className="px-2 py-1 text-xs bg-gray-800 text-gray-400 hover:text-retro-green transition-colors"
                >
                  Simple Loop
                </button>
                <button
                  onClick={() => setProgramSource(FIBONACCI_PROGRAM)}
                  className="px-2 py-1 text-xs bg-gray-800 text-gray-400 hover:text-retro-green transition-colors"
                >
                  Fibonacci
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

const DEFAULT_PROGRAM = `; Simple counting loop
    LD A, 0
    LD B, 10
    
loop:
    INC A
    DEC B
    JNZ loop
    
    HALT
`

const FIBONACCI_PROGRAM = `; Fibonacci sequence (10 iterations)
    LD A, 0         ; F(0)
    LD B, 1         ; F(1)
    LD C, 10        ; Counter

fib_loop:
    DEC C
    JZ done
    
    ; Temp = A + B
    PUSH A
    ADD A, B
    
    ; A = B, B = Temp
    LD D, A
    POP A
    LD A, B
    LD B, D
    
    JMP fib_loop

done:
    HALT            ; Result in B
`
