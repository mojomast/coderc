/**
 * CoderColossusussy 8-Bit Computer - I/O Device Interface
 * 
 * Interface for memory-mapped I/O devices
 */

/**
 * Memory-mapped I/O device interface
 */
export interface IODevice {
  /**
   * Device name for identification
   */
  name: string;

  /**
   * Starting address in I/O region (0xFF00 - 0xFFFF)
   */
  startAddress: number;

  /**
   * Ending address (inclusive)
   */
  endAddress: number;

  /**
   * Read from device register
   */
  read(address: number): number;

  /**
   * Write to device register
   */
  write(address: number, value: number): void;

  /**
   * Reset device to initial state
   */
  reset(): void;
}

/**
 * I/O Device Address Ranges
 */
export const IO_ADDRESSES = {
  KEYBOARD: { start: 0xFF00, end: 0xFF0F },
  DISPLAY: { start: 0xFF10, end: 0xFF2F },
  TIMER: { start: 0xFF30, end: 0xFF3F },
  CUSTOM: { start: 0xFF40, end: 0xFFFF },
} as const;
