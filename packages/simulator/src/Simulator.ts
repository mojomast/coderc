/**
 * CoderColossusussy 8-Bit Computer - Main Simulator
 * 
 * Orchestrates CPU, Memory, and I/O devices
 * Provides high-level control interface
 */

import { CPU, CPUState } from './cpu/CPU';
import { MemoryBus } from './memory/MemoryBus';
import { IODevice } from './memory/IODevice';

export interface SimulatorState {
  cpu: CPUState;
  memory: Uint8Array;
  timestamp: number;
}

export enum ExecutionMode {
  STOPPED,
  RUNNING,
  STEPPING,
}

/**
 * Main 8-bit computer simulator
 */
export class Simulator {
  private cpu: CPU;
  private bus: MemoryBus;
  private mode: ExecutionMode;
  private runIntervalId: NodeJS.Timeout | null = null;
  private clockSpeed: number = 1000; // Instructions per second

  constructor() {
    this.bus = new MemoryBus();
    this.cpu = new CPU(this.bus);
    this.mode = ExecutionMode.STOPPED;
  }

  /**
   * Load program into memory
   */
  loadProgram(program: Uint8Array, startAddress: number = 0): void {
    this.stop();
    this.bus.loadProgram(program, startAddress);
    this.cpu.reset();
  }

  /**
   * Execute one instruction
   */
  step(): number {
    if (this.cpu.isHalted()) {
      return 0;
    }
    return this.cpu.step();
  }

  /**
   * Start continuous execution
   */
  run(): void {
    if (this.mode === ExecutionMode.RUNNING) {
      return;
    }

    this.mode = ExecutionMode.RUNNING;
    
    // Calculate interval based on clock speed
    const intervalMs = 1000 / this.clockSpeed;
    
    this.runIntervalId = setInterval(() => {
      if (this.cpu.isHalted()) {
        this.stop();
        return;
      }
      this.cpu.step();
    }, intervalMs);
  }

  /**
   * Stop execution
   */
  stop(): void {
    if (this.runIntervalId) {
      clearInterval(this.runIntervalId);
      this.runIntervalId = null;
    }
    this.mode = ExecutionMode.STOPPED;
  }

  /**
   * Pause execution (can be resumed)
   */
  pause(): void {
    this.stop();
  }

  /**
   * Reset simulator to initial state
   */
  reset(): void {
    this.stop();
    this.cpu.reset();
    this.bus.reset();
  }

  /**
   * Set clock speed (instructions per second)
   */
  setClockSpeed(instructionsPerSecond: number): void {
    this.clockSpeed = Math.max(1, Math.min(1000000, instructionsPerSecond));
    
    // Restart if currently running
    if (this.mode === ExecutionMode.RUNNING) {
      this.stop();
      this.run();
    }
  }

  /**
   * Get current clock speed
   */
  getClockSpeed(): number {
    return this.clockSpeed;
  }

  /**
   * Register an I/O device
   */
  registerDevice(device: IODevice): void {
    this.bus.registerDevice(device);
  }

  /**
   * Get CPU state
   */
  getCPUState(): CPUState {
    return this.cpu.getState();
  }

  /**
   * Get memory bus reference
   */
  getMemoryBus(): MemoryBus {
    return this.bus;
  }

  /**
   * Get execution mode
   */
  getMode(): ExecutionMode {
    return this.mode;
  }

  /**
   * Check if simulator is running
   */
  isRunning(): boolean {
    return this.mode === ExecutionMode.RUNNING;
  }

  /**
   * Check if CPU is halted
   */
  isHalted(): boolean {
    return this.cpu.isHalted();
  }

  /**
   * Get snapshot of current state (for saving/loading)
   */
  getSnapshot(): SimulatorState {
    return {
      cpu: this.cpu.getState(),
      memory: this.bus.getMemory().getRawMemory().slice(),
      timestamp: Date.now(),
    };
  }

  /**
   * Load state snapshot
   */
  loadSnapshot(snapshot: SimulatorState): void {
    this.stop();
    this.cpu.setState(snapshot.cpu);
    
    const rawMemory = this.bus.getMemory().getRawMemory();
    rawMemory.set(snapshot.memory);
  }

  /**
   * Cleanup resources
   */
  destroy(): void {
    this.stop();
  }
}
