/**
 * CoderColossusussy 8-Bit Computer - Instruction Set Architecture
 * 
 * Instruction Format: 1 byte opcode + optional 1-2 byte operands
 * 
 * Addressing Modes:
 * - Immediate: Value directly in instruction
 * - Register: Value in register (A, B, C, D)
 * - Direct: Memory address in instruction
 * - Indirect: Memory address in register pair
 */

export enum Register {
  A = 0,  // Accumulator
  B = 1,  // General purpose
  C = 2,  // General purpose
  D = 3,  // General purpose
}

export enum Flag {
  ZERO = 0b00000001,      // Z: Result was zero
  CARRY = 0b00000010,     // C: Carry occurred
  NEGATIVE = 0b00000100,  // N: Result was negative (bit 7 set)
  OVERFLOW = 0b00001000,  // V: Signed overflow occurred
  HALT = 0b10000000,      // H: CPU halted
}

export enum Opcode {
  // Data Movement (0x00-0x0F)
  NOP = 0x00,      // No operation
  LD_R_IMM = 0x01, // Load register with immediate value
  LD_R_R = 0x02,   // Load register from register
  LD_R_MEM = 0x03, // Load register from memory
  ST_MEM_R = 0x04, // Store register to memory
  PUSH = 0x05,     // Push register to stack
  POP = 0x06,      // Pop from stack to register

  // Arithmetic (0x10-0x1F)
  ADD_R_R = 0x10,  // Add register to register
  ADD_R_IMM = 0x11, // Add immediate to register
  SUB_R_R = 0x12,  // Subtract register from register
  SUB_R_IMM = 0x13, // Subtract immediate from register
  INC = 0x14,      // Increment register
  DEC = 0x15,      // Decrement register
  CMP_R_R = 0x16,  // Compare registers (sets flags)
  CMP_R_IMM = 0x17, // Compare register with immediate

  // Logic (0x20-0x2F)
  AND_R_R = 0x20,  // Bitwise AND
  AND_R_IMM = 0x21,
  OR_R_R = 0x22,   // Bitwise OR
  OR_R_IMM = 0x23,
  XOR_R_R = 0x24,  // Bitwise XOR
  XOR_R_IMM = 0x25,
  NOT = 0x26,      // Bitwise NOT
  SHL = 0x27,      // Shift left
  SHR = 0x28,      // Shift right

  // Control Flow (0x30-0x3F)
  JMP = 0x30,      // Unconditional jump
  JZ = 0x31,       // Jump if zero
  JNZ = 0x32,      // Jump if not zero
  JC = 0x33,       // Jump if carry
  JNC = 0x34,      // Jump if not carry
  CALL = 0x35,     // Call subroutine
  RET = 0x36,      // Return from subroutine
  HALT = 0xFF,     // Halt execution
}

export interface Instruction {
  opcode: Opcode;
  mnemonic: string;
  operands: number;  // Number of operand bytes
  cycles: number;    // Clock cycles to execute
  description: string;
}

/**
 * Complete instruction set definition
 */
export const INSTRUCTION_SET: Record<Opcode, Instruction> = {
  [Opcode.NOP]: {
    opcode: Opcode.NOP,
    mnemonic: 'NOP',
    operands: 0,
    cycles: 1,
    description: 'No operation',
  },
  [Opcode.LD_R_IMM]: {
    opcode: Opcode.LD_R_IMM,
    mnemonic: 'LD',
    operands: 2,
    cycles: 2,
    description: 'Load register with immediate value',
  },
  [Opcode.LD_R_R]: {
    opcode: Opcode.LD_R_R,
    mnemonic: 'LD',
    operands: 2,
    cycles: 1,
    description: 'Load register from register',
  },
  [Opcode.LD_R_MEM]: {
    opcode: Opcode.LD_R_MEM,
    mnemonic: 'LD',
    operands: 3,
    cycles: 3,
    description: 'Load register from memory',
  },
  [Opcode.ST_MEM_R]: {
    opcode: Opcode.ST_MEM_R,
    mnemonic: 'ST',
    operands: 3,
    cycles: 3,
    description: 'Store register to memory',
  },
  [Opcode.PUSH]: {
    opcode: Opcode.PUSH,
    mnemonic: 'PUSH',
    operands: 1,
    cycles: 2,
    description: 'Push register to stack',
  },
  [Opcode.POP]: {
    opcode: Opcode.POP,
    mnemonic: 'POP',
    operands: 1,
    cycles: 2,
    description: 'Pop from stack to register',
  },
  [Opcode.ADD_R_R]: {
    opcode: Opcode.ADD_R_R,
    mnemonic: 'ADD',
    operands: 2,
    cycles: 1,
    description: 'Add register to register',
  },
  [Opcode.ADD_R_IMM]: {
    opcode: Opcode.ADD_R_IMM,
    mnemonic: 'ADD',
    operands: 2,
    cycles: 2,
    description: 'Add immediate to register',
  },
  [Opcode.SUB_R_R]: {
    opcode: Opcode.SUB_R_R,
    mnemonic: 'SUB',
    operands: 2,
    cycles: 1,
    description: 'Subtract register from register',
  },
  [Opcode.SUB_R_IMM]: {
    opcode: Opcode.SUB_R_IMM,
    mnemonic: 'SUB',
    operands: 2,
    cycles: 2,
    description: 'Subtract immediate from register',
  },
  [Opcode.INC]: {
    opcode: Opcode.INC,
    mnemonic: 'INC',
    operands: 1,
    cycles: 1,
    description: 'Increment register',
  },
  [Opcode.DEC]: {
    opcode: Opcode.DEC,
    mnemonic: 'DEC',
    operands: 1,
    cycles: 1,
    description: 'Decrement register',
  },
  [Opcode.CMP_R_R]: {
    opcode: Opcode.CMP_R_R,
    mnemonic: 'CMP',
    operands: 2,
    cycles: 1,
    description: 'Compare registers',
  },
  [Opcode.CMP_R_IMM]: {
    opcode: Opcode.CMP_R_IMM,
    mnemonic: 'CMP',
    operands: 2,
    cycles: 2,
    description: 'Compare register with immediate',
  },
  [Opcode.AND_R_R]: {
    opcode: Opcode.AND_R_R,
    mnemonic: 'AND',
    operands: 2,
    cycles: 1,
    description: 'Bitwise AND',
  },
  [Opcode.AND_R_IMM]: {
    opcode: Opcode.AND_R_IMM,
    mnemonic: 'AND',
    operands: 2,
    cycles: 2,
    description: 'Bitwise AND with immediate',
  },
  [Opcode.OR_R_R]: {
    opcode: Opcode.OR_R_R,
    mnemonic: 'OR',
    operands: 2,
    cycles: 1,
    description: 'Bitwise OR',
  },
  [Opcode.OR_R_IMM]: {
    opcode: Opcode.OR_R_IMM,
    mnemonic: 'OR',
    operands: 2,
    cycles: 2,
    description: 'Bitwise OR with immediate',
  },
  [Opcode.XOR_R_R]: {
    opcode: Opcode.XOR_R_R,
    mnemonic: 'XOR',
    operands: 2,
    cycles: 1,
    description: 'Bitwise XOR',
  },
  [Opcode.XOR_R_IMM]: {
    opcode: Opcode.XOR_R_IMM,
    mnemonic: 'XOR',
    operands: 2,
    cycles: 2,
    description: 'Bitwise XOR with immediate',
  },
  [Opcode.NOT]: {
    opcode: Opcode.NOT,
    mnemonic: 'NOT',
    operands: 1,
    cycles: 1,
    description: 'Bitwise NOT',
  },
  [Opcode.SHL]: {
    opcode: Opcode.SHL,
    mnemonic: 'SHL',
    operands: 1,
    cycles: 1,
    description: 'Shift left',
  },
  [Opcode.SHR]: {
    opcode: Opcode.SHR,
    mnemonic: 'SHR',
    operands: 1,
    cycles: 1,
    description: 'Shift right',
  },
  [Opcode.JMP]: {
    opcode: Opcode.JMP,
    mnemonic: 'JMP',
    operands: 2,
    cycles: 2,
    description: 'Unconditional jump',
  },
  [Opcode.JZ]: {
    opcode: Opcode.JZ,
    mnemonic: 'JZ',
    operands: 2,
    cycles: 2,
    description: 'Jump if zero',
  },
  [Opcode.JNZ]: {
    opcode: Opcode.JNZ,
    mnemonic: 'JNZ',
    operands: 2,
    cycles: 2,
    description: 'Jump if not zero',
  },
  [Opcode.JC]: {
    opcode: Opcode.JC,
    mnemonic: 'JC',
    operands: 2,
    cycles: 2,
    description: 'Jump if carry',
  },
  [Opcode.JNC]: {
    opcode: Opcode.JNC,
    mnemonic: 'JNC',
    operands: 2,
    cycles: 2,
    description: 'Jump if not carry',
  },
  [Opcode.CALL]: {
    opcode: Opcode.CALL,
    mnemonic: 'CALL',
    operands: 2,
    cycles: 3,
    description: 'Call subroutine',
  },
  [Opcode.RET]: {
    opcode: Opcode.RET,
    mnemonic: 'RET',
    operands: 0,
    cycles: 2,
    description: 'Return from subroutine',
  },
  [Opcode.HALT]: {
    opcode: Opcode.HALT,
    mnemonic: 'HALT',
    operands: 0,
    cycles: 1,
    description: 'Halt execution',
  },
};
