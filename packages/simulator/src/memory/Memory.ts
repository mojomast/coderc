/**
 * CoderColossusussy 8-Bit Computer - Memory System
 * 
 * 64KB addressable memory (0x0000 - 0xFFFF)
 * 
 * Memory Map:
 * 0x0000 - 0xFEFF: General Purpose RAM (65280 bytes)
 * 0xFF00 - 0xFFFF: Memory-Mapped I/O (256 bytes)
 */

export const MEMORY_SIZE = 0x10000;  // 64KB
export const IO_START = 0xFF00;       // I/O region starts here

/**
 * 64KB Memory implementation
 */
export class Memory {
  private data: Uint8Array;

  constructor() {
    this.data = new Uint8Array(MEMORY_SIZE);
  }

  /**
   * Read byte from memory address
   */
  read(address: number): number {
    if (address < 0 || address >= MEMORY_SIZE) {
      throw new Error(`Memory read out of bounds: 0x${address.toString(16)}`);
    }
    return this.data[address];
  }

  /**
   * Write byte to memory address
   */
  write(address: number, value: number): void {
    if (address < 0 || address >= MEMORY_SIZE) {
      throw new Error(`Memory write out of bounds: 0x${address.toString(16)}`);
    }
    this.data[address] = value & 0xFF;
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
   * Load program into memory starting at address
   */
  loadProgram(program: Uint8Array, startAddress: number = 0): void {
    if (startAddress + program.length > MEMORY_SIZE) {
      throw new Error('Program too large for memory');
    }
    this.data.set(program, startAddress);
  }

  /**
   * Clear all memory (set to 0)
   */
  clear(): void {
    this.data.fill(0);
  }

  /**
   * Get memory snapshot (for debugging/visualization)
   */
  dump(start: number = 0, length: number = 256): Uint8Array {
    return this.data.slice(start, start + length);
  }

  /**
   * Get direct reference to memory (use with caution)
   */
  getRawMemory(): Uint8Array {
    return this.data;
  }

  /**
   * Check if address is in I/O region
   */
  static isIOAddress(address: number): boolean {
    return address >= IO_START && address < MEMORY_SIZE;
  }
}
