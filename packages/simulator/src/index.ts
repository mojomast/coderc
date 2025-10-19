/**
 * CoderColossusussy 8-Bit Computer Simulator
 * 
 * Public API exports
 */

// Main Simulator
export { Simulator, ExecutionMode } from './Simulator';
export type { SimulatorState } from './Simulator';

// CPU
export { CPU } from './cpu/CPU';
export type { CPUState } from './cpu/CPU';
export { ALU } from './cpu/ALU';
export type { ALUResult } from './cpu/ALU';
export { Register, Flag, Opcode, INSTRUCTION_SET } from './cpu/instructions';
export type { Instruction } from './cpu/instructions';

// Memory
export { Memory, MEMORY_SIZE, IO_START } from './memory/Memory';
export { MemoryBus } from './memory/MemoryBus';
export { IO_ADDRESSES } from './memory/IODevice';
export type { IODevice } from './memory/IODevice';

// Assembler
export { Assembler } from './assembler/Assembler';
export { Lexer } from './assembler/Lexer';
export { AssemblyError } from './assembler/types';
export type { AssembledProgram, Token, TokenType } from './assembler/types';
