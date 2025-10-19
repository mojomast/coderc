'use client'

/**
 * SimulatorProvider - React Context for Simulator Instance
 * 
 * Provides shared access to the 8-bit computer simulator across all components.
 * Manages simulator lifecycle, state updates, and event subscriptions.
 */

import React, { createContext, useContext, useEffect, useRef, useState, ReactNode } from 'react'
import { Simulator, CPUState } from '@codercolossusussy/simulator'

interface SimulatorContextValue {
  simulator: Simulator | null
  cpuState: CPUState | null
  memory: Uint8Array | null
  isRunning: boolean
  isHalted: boolean
  clockSpeed: number
  refreshRate: number
  
  // Control methods
  step: () => void
  run: () => void
  pause: () => void
  reset: () => void
  loadProgram: (program: Uint8Array, startAddress?: number) => void
  setClockSpeed: (speed: number) => void
  
  // State access
  getMemoryByte: (address: number) => number
  getMemoryRange: (start: number, length: number) => Uint8Array
}

const SimulatorContext = createContext<SimulatorContextValue | null>(null)

interface SimulatorProviderProps {
  children: ReactNode
  refreshRate?: number // Hz for UI updates (default: 60)
}

export function SimulatorProvider({ children, refreshRate = 60 }: SimulatorProviderProps) {
  const simulatorRef = useRef<Simulator | null>(null)
  const [cpuState, setCpuState] = useState<CPUState | null>(null)
  const [memory, setMemory] = useState<Uint8Array | null>(null)
  const [isRunning, setIsRunning] = useState(false)
  const [isHalted, setIsHalted] = useState(false)
  const [clockSpeed, setClockSpeedState] = useState(1000)
  const updateIntervalRef = useRef<NodeJS.Timeout | null>(null)

  // Initialize simulator on mount
  useEffect(() => {
    simulatorRef.current = new Simulator()
    updateState()

    // Start periodic UI updates
    const intervalMs = 1000 / refreshRate
    updateIntervalRef.current = setInterval(() => {
      updateState()
    }, intervalMs)

    return () => {
      if (updateIntervalRef.current) {
        clearInterval(updateIntervalRef.current)
      }
      if (simulatorRef.current) {
        simulatorRef.current.destroy()
      }
    }
  }, [refreshRate])

  // Update state from simulator
  const updateState = () => {
    if (!simulatorRef.current) return

    const sim = simulatorRef.current
    setCpuState(sim.getCPUState())
    setMemory(sim.getMemoryBus().getMemory().getRawMemory().slice())
    setIsRunning(sim.isRunning())
    setIsHalted(sim.isHalted())
    setClockSpeedState(sim.getClockSpeed())
  }

  // Control methods
  const step = () => {
    if (!simulatorRef.current) return
    simulatorRef.current.step()
    updateState()
  }

  const run = () => {
    if (!simulatorRef.current) return
    simulatorRef.current.run()
    updateState()
  }

  const pause = () => {
    if (!simulatorRef.current) return
    simulatorRef.current.pause()
    updateState()
  }

  const reset = () => {
    if (!simulatorRef.current) return
    simulatorRef.current.reset()
    updateState()
  }

  const loadProgram = (program: Uint8Array, startAddress = 0) => {
    if (!simulatorRef.current) return
    simulatorRef.current.loadProgram(program, startAddress)
    updateState()
  }

  const setClockSpeed = (speed: number) => {
    if (!simulatorRef.current) return
    simulatorRef.current.setClockSpeed(speed)
    setClockSpeedState(speed)
  }

  const getMemoryByte = (address: number): number => {
    if (!simulatorRef.current) return 0
    return simulatorRef.current.getMemoryBus().read(address)
  }

  const getMemoryRange = (start: number, length: number): Uint8Array => {
    if (!simulatorRef.current) return new Uint8Array(length)
    const result = new Uint8Array(length)
    const bus = simulatorRef.current.getMemoryBus()
    for (let i = 0; i < length; i++) {
      result[i] = bus.read(start + i)
    }
    return result
  }

  const value: SimulatorContextValue = {
    simulator: simulatorRef.current,
    cpuState,
    memory,
    isRunning,
    isHalted,
    clockSpeed,
    refreshRate,
    step,
    run,
    pause,
    reset,
    loadProgram,
    setClockSpeed,
    getMemoryByte,
    getMemoryRange,
  }

  return (
    <SimulatorContext.Provider value={value}>
      {children}
    </SimulatorContext.Provider>
  )
}

/**
 * Custom hook to access simulator context
 */
export function useSimulator() {
  const context = useContext(SimulatorContext)
  if (!context) {
    throw new Error('useSimulator must be used within SimulatorProvider')
  }
  return context
}
