/**
 * CoderColossusussy 8-Bit Computer - Arithmetic Logic Unit
 * 
 * Performs all arithmetic and logical operations.
 * Updates CPU flags based on results.
 */

import { Flag } from './instructions';

export interface ALUResult {
  result: number;  // 8-bit result (0-255)
  flags: number;   // Updated flag register
}

/**
 * 8-bit Arithmetic Logic Unit
 */
export class ALU {
  /**
   * Add two 8-bit values
   */
  add(a: number, b: number, currentFlags: number): ALUResult {
    const result = (a + b) & 0xFF;
    const carry = (a + b) > 0xFF;
    
    return {
      result,
      flags: this.calculateFlags(result, carry, currentFlags),
    };
  }

  /**
   * Subtract two 8-bit values (a - b)
   */
  sub(a: number, b: number, currentFlags: number): ALUResult {
    const result = (a - b) & 0xFF;
    const carry = a < b;  // Borrow occurred
    
    return {
      result,
      flags: this.calculateFlags(result, carry, currentFlags),
    };
  }

  /**
   * Increment 8-bit value
   */
  inc(a: number, currentFlags: number): ALUResult {
    return this.add(a, 1, currentFlags);
  }

  /**
   * Decrement 8-bit value
   */
  dec(a: number, currentFlags: number): ALUResult {
    return this.sub(a, 1, currentFlags);
  }

  /**
   * Bitwise AND
   */
  and(a: number, b: number, currentFlags: number): ALUResult {
    const result = (a & b) & 0xFF;
    
    return {
      result,
      flags: this.calculateFlags(result, false, currentFlags),
    };
  }

  /**
   * Bitwise OR
   */
  or(a: number, b: number, currentFlags: number): ALUResult {
    const result = (a | b) & 0xFF;
    
    return {
      result,
      flags: this.calculateFlags(result, false, currentFlags),
    };
  }

  /**
   * Bitwise XOR
   */
  xor(a: number, b: number, currentFlags: number): ALUResult {
    const result = (a ^ b) & 0xFF;
    
    return {
      result,
      flags: this.calculateFlags(result, false, currentFlags),
    };
  }

  /**
   * Bitwise NOT
   */
  not(a: number, currentFlags: number): ALUResult {
    const result = (~a) & 0xFF;
    
    return {
      result,
      flags: this.calculateFlags(result, false, currentFlags),
    };
  }

  /**
   * Shift left (logical)
   */
  shl(a: number, currentFlags: number): ALUResult {
    const carry = (a & 0x80) !== 0;  // Bit 7 becomes carry
    const result = (a << 1) & 0xFF;
    
    return {
      result,
      flags: this.calculateFlags(result, carry, currentFlags),
    };
  }

  /**
   * Shift right (logical)
   */
  shr(a: number, currentFlags: number): ALUResult {
    const carry = (a & 0x01) !== 0;  // Bit 0 becomes carry
    const result = (a >>> 1) & 0xFF;
    
    return {
      result,
      flags: this.calculateFlags(result, carry, currentFlags),
    };
  }

  /**
   * Compare two values (same as subtract but doesn't store result)
   * Only updates flags
   */
  compare(a: number, b: number, currentFlags: number): ALUResult {
    return this.sub(a, b, currentFlags);
  }

  /**
   * Calculate CPU flags based on result
   * 
   * @param result - The operation result
   * @param carry - Whether a carry/borrow occurred
   * @param currentFlags - Current flag register value
   * @returns Updated flags
   */
  private calculateFlags(result: number, carry: boolean, currentFlags: number): number {
    let flags = currentFlags & Flag.HALT;  // Preserve HALT flag
    
    // Zero flag: Result is zero
    if (result === 0) {
      flags |= Flag.ZERO;
    }
    
    // Carry flag
    if (carry) {
      flags |= Flag.CARRY;
    }
    
    // Negative flag: Bit 7 is set
    if ((result & 0x80) !== 0) {
      flags |= Flag.NEGATIVE;
    }
    
    return flags;
  }

  /**
   * Check if a specific flag is set
   */
  static isFlagSet(flags: number, flag: Flag): boolean {
    return (flags & flag) !== 0;
  }

  /**
   * Set a specific flag
   */
  static setFlag(flags: number, flag: Flag): number {
    return flags | flag;
  }

  /**
   * Clear a specific flag
   */
  static clearFlag(flags: number, flag: Flag): number {
    return flags & ~flag;
  }
}
