/**
 * CoderColossusussy 8-Bit Computer - CPU Core
 * 
 * 8-bit CPU with:
 * - 4 general purpose registers (A, B, C, D)
 * - Program Counter (PC)
 * - Stack Pointer (SP)
 * - Flags register (FLAGS)
 * - Cycle-accurate execution
 */

import { ALU } from './ALU';
import { Register, Flag, Opcode, INSTRUCTION_SET } from './instructions';
import { MemoryBus } from '../memory/MemoryBus';

export interface CPUState {
  registers: {
    A: number;
    B: number;
    C: number;
    D: number;
  };
  PC: number;    // Program Counter
  SP: number;    // Stack Pointer
  FLAGS: number; // Flag register
  cycles: number; // Total cycles executed
  halted: boolean;
}

/**
 * 8-bit CPU implementation
 */
export class CPU {
  // Registers
  private A: number = 0;
  private B: number = 0;
  private C: number = 0;
  private D: number = 0;
  private PC: number = 0;
  private SP: number = 0xFEFF; // Stack grows downward from 0xFEFF
  private FLAGS: number = 0;

  // Subsystems
  private alu: ALU;
  private bus: MemoryBus;

  // State
  private cycles: number = 0;
  private halted: boolean = false;

  constructor(bus: MemoryBus) {
    this.bus = bus;
    this.alu = new ALU();
  }

  /**
   * Execute one instruction
   */
  step(): number {
    if (this.halted) {
      return 0;
    }

    // Fetch
    const opcode = this.fetch();
    
    // Decode & Execute
    const cyclesUsed = this.execute(opcode);
    
    this.cycles += cyclesUsed;
    return cyclesUsed;
  }

  /**
   * Fetch next byte and increment PC
   */
  private fetch(): number {
    const byte = this.bus.read(this.PC);
    this.PC = (this.PC + 1) & 0xFFFF;
    return byte;
  }

  /**
   * Fetch 16-bit address (little-endian)
   */
  private fetchAddress(): number {
    const low = this.fetch();
    const high = this.fetch();
    return (high << 8) | low;
  }

  /**
   * Execute instruction
   */
  private execute(opcode: number): number {
    const instruction = INSTRUCTION_SET[opcode as Opcode];
    
    if (!instruction) {
      throw new Error(`Unknown opcode: 0x${opcode.toString(16)}`);
    }

    switch (opcode) {
      // Data Movement
      case Opcode.NOP:
        break;

      case Opcode.LD_R_IMM: {
        const reg = this.fetch();
        const value = this.fetch();
        this.setRegister(reg, value);
        break;
      }

      case Opcode.LD_R_R: {
        const destReg = this.fetch();
        const srcReg = this.fetch();
        this.setRegister(destReg, this.getRegister(srcReg));
        break;
      }

      case Opcode.LD_R_MEM: {
        const reg = this.fetch();
        const address = this.fetchAddress();
        this.setRegister(reg, this.bus.read(address));
        break;
      }

      case Opcode.ST_MEM_R: {
        const address = this.fetchAddress();
        const reg = this.fetch();
        this.bus.write(address, this.getRegister(reg));
        break;
      }

      case Opcode.PUSH: {
        const reg = this.fetch();
        this.push(this.getRegister(reg));
        break;
      }

      case Opcode.POP: {
        const reg = this.fetch();
        this.setRegister(reg, this.pop());
        break;
      }

      // Arithmetic
      case Opcode.ADD_R_R: {
        const destReg = this.fetch();
        const srcReg = this.fetch();
        const result = this.alu.add(
          this.getRegister(destReg),
          this.getRegister(srcReg),
          this.FLAGS
        );
        this.setRegister(destReg, result.result);
        this.FLAGS = result.flags;
        break;
      }

      case Opcode.ADD_R_IMM: {
        const reg = this.fetch();
        const value = this.fetch();
        const result = this.alu.add(this.getRegister(reg), value, this.FLAGS);
        this.setRegister(reg, result.result);
        this.FLAGS = result.flags;
        break;
      }

      case Opcode.SUB_R_R: {
        const destReg = this.fetch();
        const srcReg = this.fetch();
        const result = this.alu.sub(
          this.getRegister(destReg),
          this.getRegister(srcReg),
          this.FLAGS
        );
        this.setRegister(destReg, result.result);
        this.FLAGS = result.flags;
        break;
      }

      case Opcode.SUB_R_IMM: {
        const reg = this.fetch();
        const value = this.fetch();
        const result = this.alu.sub(this.getRegister(reg), value, this.FLAGS);
        this.setRegister(reg, result.result);
        this.FLAGS = result.flags;
        break;
      }

      case Opcode.INC: {
        const reg = this.fetch();
        const result = this.alu.inc(this.getRegister(reg), this.FLAGS);
        this.setRegister(reg, result.result);
        this.FLAGS = result.flags;
        break;
      }

      case Opcode.DEC: {
        const reg = this.fetch();
        const result = this.alu.dec(this.getRegister(reg), this.FLAGS);
        this.setRegister(reg, result.result);
        this.FLAGS = result.flags;
        break;
      }

      case Opcode.CMP_R_R: {
        const reg1 = this.fetch();
        const reg2 = this.fetch();
        const result = this.alu.compare(
          this.getRegister(reg1),
          this.getRegister(reg2),
          this.FLAGS
        );
        this.FLAGS = result.flags;
        break;
      }

      case Opcode.CMP_R_IMM: {
        const reg = this.fetch();
        const value = this.fetch();
        const result = this.alu.compare(this.getRegister(reg), value, this.FLAGS);
        this.FLAGS = result.flags;
        break;
      }

      // Logic
      case Opcode.AND_R_R: {
        const destReg = this.fetch();
        const srcReg = this.fetch();
        const result = this.alu.and(
          this.getRegister(destReg),
          this.getRegister(srcReg),
          this.FLAGS
        );
        this.setRegister(destReg, result.result);
        this.FLAGS = result.flags;
        break;
      }

      case Opcode.AND_R_IMM: {
        const reg = this.fetch();
        const value = this.fetch();
        const result = this.alu.and(this.getRegister(reg), value, this.FLAGS);
        this.setRegister(reg, result.result);
        this.FLAGS = result.flags;
        break;
      }

      case Opcode.OR_R_R: {
        const destReg = this.fetch();
        const srcReg = this.fetch();
        const result = this.alu.or(
          this.getRegister(destReg),
          this.getRegister(srcReg),
          this.FLAGS
        );
        this.setRegister(destReg, result.result);
        this.FLAGS = result.flags;
        break;
      }

      case Opcode.OR_R_IMM: {
        const reg = this.fetch();
        const value = this.fetch();
        const result = this.alu.or(this.getRegister(reg), value, this.FLAGS);
        this.setRegister(reg, result.result);
        this.FLAGS = result.flags;
        break;
      }

      case Opcode.XOR_R_R: {
        const destReg = this.fetch();
        const srcReg = this.fetch();
        const result = this.alu.xor(
          this.getRegister(destReg),
          this.getRegister(srcReg),
          this.FLAGS
        );
        this.setRegister(destReg, result.result);
        this.FLAGS = result.flags;
        break;
      }

      case Opcode.XOR_R_IMM: {
        const reg = this.fetch();
        const value = this.fetch();
        const result = this.alu.xor(this.getRegister(reg), value, this.FLAGS);
        this.setRegister(reg, result.result);
        this.FLAGS = result.flags;
        break;
      }

      case Opcode.NOT: {
        const reg = this.fetch();
        const result = this.alu.not(this.getRegister(reg), this.FLAGS);
        this.setRegister(reg, result.result);
        this.FLAGS = result.flags;
        break;
      }

      case Opcode.SHL: {
        const reg = this.fetch();
        const result = this.alu.shl(this.getRegister(reg), this.FLAGS);
        this.setRegister(reg, result.result);
        this.FLAGS = result.flags;
        break;
      }

      case Opcode.SHR: {
        const reg = this.fetch();
        const result = this.alu.shr(this.getRegister(reg), this.FLAGS);
        this.setRegister(reg, result.result);
        this.FLAGS = result.flags;
        break;
      }

      // Control Flow
      case Opcode.JMP: {
        const address = this.fetchAddress();
        this.PC = address;
        break;
      }

      case Opcode.JZ: {
        const address = this.fetchAddress();
        if (ALU.isFlagSet(this.FLAGS, Flag.ZERO)) {
          this.PC = address;
        }
        break;
      }

      case Opcode.JNZ: {
        const address = this.fetchAddress();
        if (!ALU.isFlagSet(this.FLAGS, Flag.ZERO)) {
          this.PC = address;
        }
        break;
      }

      case Opcode.JC: {
        const address = this.fetchAddress();
        if (ALU.isFlagSet(this.FLAGS, Flag.CARRY)) {
          this.PC = address;
        }
        break;
      }

      case Opcode.JNC: {
        const address = this.fetchAddress();
        if (!ALU.isFlagSet(this.FLAGS, Flag.CARRY)) {
          this.PC = address;
        }
        break;
      }

      case Opcode.CALL: {
        const address = this.fetchAddress();
        this.pushWord(this.PC);
        this.PC = address;
        break;
      }

      case Opcode.RET: {
        this.PC = this.popWord();
        break;
      }

      case Opcode.HALT:
        this.halted = true;
        this.FLAGS = ALU.setFlag(this.FLAGS, Flag.HALT);
        break;

      default:
        throw new Error(`Unimplemented opcode: 0x${opcode.toString(16)}`);
    }

    return instruction.cycles;
  }

  /**
   * Get register value
   */
  private getRegister(reg: number): number {
    switch (reg) {
      case Register.A: return this.A;
      case Register.B: return this.B;
      case Register.C: return this.C;
      case Register.D: return this.D;
      default: throw new Error(`Invalid register: ${reg}`);
    }
  }

  /**
   * Set register value
   */
  private setRegister(reg: number, value: number): void {
    const val = value & 0xFF;
    switch (reg) {
      case Register.A: this.A = val; break;
      case Register.B: this.B = val; break;
      case Register.C: this.C = val; break;
      case Register.D: this.D = val; break;
      default: throw new Error(`Invalid register: ${reg}`);
    }
  }

  /**
   * Push byte to stack
   */
  private push(value: number): void {
    this.bus.write(this.SP, value & 0xFF);
    this.SP = (this.SP - 1) & 0xFFFF;
  }

  /**
   * Pop byte from stack
   */
  private pop(): number {
    this.SP = (this.SP + 1) & 0xFFFF;
    return this.bus.read(this.SP);
  }

  /**
   * Push 16-bit word to stack
   */
  private pushWord(value: number): void {
    this.push((value >> 8) & 0xFF);
    this.push(value & 0xFF);
  }

  /**
   * Pop 16-bit word from stack
   */
  private popWord(): number {
    const low = this.pop();
    const high = this.pop();
    return (high << 8) | low;
  }

  /**
   * Reset CPU to initial state
   */
  reset(): void {
    this.A = 0;
    this.B = 0;
    this.C = 0;
    this.D = 0;
    this.PC = 0;
    this.SP = 0xFEFF;
    this.FLAGS = 0;
    this.cycles = 0;
    this.halted = false;
  }

  /**
   * Get current CPU state (for visualization/debugging)
   */
  getState(): CPUState {
    return {
      registers: {
        A: this.A,
        B: this.B,
        C: this.C,
        D: this.D,
      },
      PC: this.PC,
      SP: this.SP,
      FLAGS: this.FLAGS,
      cycles: this.cycles,
      halted: this.halted,
    };
  }

  /**
   * Set CPU state (for loading saved states)
   */
  setState(state: CPUState): void {
    this.A = state.registers.A & 0xFF;
    this.B = state.registers.B & 0xFF;
    this.C = state.registers.C & 0xFF;
    this.D = state.registers.D & 0xFF;
    this.PC = state.PC & 0xFFFF;
    this.SP = state.SP & 0xFFFF;
    this.FLAGS = state.FLAGS & 0xFF;
    this.cycles = state.cycles;
    this.halted = state.halted;
  }

  /**
   * Check if CPU is halted
   */
  isHalted(): boolean {
    return this.halted;
  }

  /**
   * Get total cycles executed
   */
  getCycles(): number {
    return this.cycles;
  }
}
