/**
 * CoderColossusussy 8-Bit Computer - Memory Bus
 * 
 * Routes memory accesses to RAM or I/O devices
 */

import { Memory, IO_START } from './Memory';
import { IODevice } from './IODevice';

/**
 * Memory Bus with I/O device routing
 */
export class MemoryBus {
  private memory: Memory;
  private ioDevices: IODevice[];

  constructor() {
    this.memory = new Memory();
    this.ioDevices = [];
  }

  /**
   * Register an I/O device
   */
  registerDevice(device: IODevice): void {
    // Check for address conflicts
    for (const existing of this.ioDevices) {
      const overlap =
        (device.startAddress >= existing.startAddress &&
          device.startAddress <= existing.endAddress) ||
        (device.endAddress >= existing.startAddress &&
          device.endAddress <= existing.endAddress);

      if (overlap) {
        throw new Error(
          `I/O address conflict: ${device.name} overlaps with ${existing.name}`
        );
      }
    }

    this.ioDevices.push(device);
  }

  /**
   * Read byte from memory or I/O device
   */
  read(address: number): number {
    if (address >= IO_START) {
      // Check I/O devices
      for (const device of this.ioDevices) {
        if (address >= device.startAddress && address <= device.endAddress) {
          return device.read(address);
        }
      }
      // No device registered, return 0
      return 0;
    }

    return this.memory.read(address);
  }

  /**
   * Write byte to memory or I/O device
   */
  write(address: number, value: number): void {
    if (address >= IO_START) {
      // Check I/O devices
      for (const device of this.ioDevices) {
        if (address >= device.startAddress && address <= device.endAddress) {
          device.write(address, value);
          return;
        }
      }
      // No device registered, ignore write
      return;
    }

    this.memory.write(address, value);
  }

  /**
   * Read 16-bit word (little-endian)
   */
  readWord(address: number): number {
    const low = this.read(address);
    const high = this.read(address + 1);
    return (high << 8) | low;
  }

  /**
   * Write 16-bit word (little-endian)
   */
  writeWord(address: number, value: number): void {
    this.write(address, value & 0xFF);
    this.write(address + 1, (value >> 8) & 0xFF);
  }

  /**
   * Load program into memory
   */
  loadProgram(program: Uint8Array, startAddress: number = 0): void {
    this.memory.loadProgram(program, startAddress);
  }

  /**
   * Clear all memory and reset I/O devices
   */
  reset(): void {
    this.memory.clear();
    for (const device of this.ioDevices) {
      device.reset();
    }
  }

  /**
   * Get memory reference (for visualization)
   */
  getMemory(): Memory {
    return this.memory;
  }

  /**
   * Get registered I/O devices
   */
  getDevices(): IODevice[] {
    return [...this.ioDevices];
  }
}
