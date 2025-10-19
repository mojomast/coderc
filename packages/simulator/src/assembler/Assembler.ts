/**
 * CoderColossusussy Assembler - Main Assembler
 * 
 * Converts assembly source code to machine code bytecode
 */

import { Lexer } from './Lexer';
import { Token, TokenType, AssemblyError, AssembledProgram } from './types';
import { Opcode, Register } from '../cpu/instructions';

/**
 * Assembly language assembler
 */
export class Assembler {
  private tokens: Token[] = [];
  private current: number = 0;
  private bytecode: number[] = [];
  private symbols: Map<string, number> = new Map();
  private references: Map<number, string> = new Map(); // offset -> label
  private lineMap: Map<number, number> = new Map();

  /**
   * Assemble source code to bytecode
   */
  assemble(source: string): AssembledProgram {
    // Initialize state
    this.tokens = [];
    this.current = 0;
    this.bytecode = [];
    this.symbols = new Map();
    this.references = new Map();
    this.lineMap = new Map();

    // Tokenize
    const lexer = new Lexer(source);
    this.tokens = lexer.tokenize();

    // Two-pass assembly
    this.firstPass();
    this.secondPass();

    return {
      bytecode: new Uint8Array(this.bytecode),
      symbols: this.symbols,
      lineMap: this.lineMap,
    };
  }

  /**
   * First pass: Build symbol table
   */
  private firstPass(): void {
    this.current = 0;
    let address = 0;

    while (!this.isAtEnd()) {
      const token = this.peek();

      if (token.type === TokenType.IDENTIFIER) {
        const next = this.peekNext();
        if (next && next.type === TokenType.COLON) {
          // Label definition
          this.symbols.set(token.value, address);
          this.advance(); // identifier
          this.advance(); // colon
          this.skipNewlines();
          continue;
        }
      }

      if (token.type === TokenType.IDENTIFIER) {
        // Instruction - estimate size
        const mnemonic = token.value.toUpperCase();
        address += this.estimateInstructionSize(mnemonic);
        this.skipToNextLine();
      } else {
        this.advance();
      }
    }
  }

  /**
   * Second pass: Generate bytecode
   */
  private secondPass(): void {
    this.current = 0;
    this.bytecode = [];

    while (!this.isAtEnd()) {
      const token = this.peek();

      if (token.type === TokenType.NEWLINE) {
        this.advance();
        continue;
      }

      if (token.type === TokenType.IDENTIFIER) {
        const next = this.peekNext();
        if (next && next.type === TokenType.COLON) {
          // Label - skip
          this.advance();
          this.advance();
          continue;
        }

        // Instruction
        this.assembleInstruction();
      } else if (token.type === TokenType.EOF) {
        break;
      } else {
        throw new AssemblyError(
          `Unexpected token: ${token.value}`,
          token.line,
          token.column
        );
      }
    }

    // Resolve label references
    this.resolveReferences();
  }

  /**
   * Assemble a single instruction
   */
  private assembleInstruction(): void {
    const token = this.advance();
    const mnemonic = token.value.toUpperCase();
    const lineNum = token.line;

    // Map bytecode offset to source line
    this.lineMap.set(this.bytecode.length, lineNum);

    switch (mnemonic) {
      case 'NOP':
        this.emit(Opcode.NOP);
        break;

      case 'LD':
        this.assembleLd();
        break;

      case 'ST':
        this.assembleSt();
        break;

      case 'PUSH':
        this.assemblePush();
        break;

      case 'POP':
        this.assemblePop();
        break;

      case 'ADD':
        this.assembleArithmetic(Opcode.ADD_R_R, Opcode.ADD_R_IMM);
        break;

      case 'SUB':
        this.assembleArithmetic(Opcode.SUB_R_R, Opcode.SUB_R_IMM);
        break;

      case 'INC':
        this.assembleUnary(Opcode.INC);
        break;

      case 'DEC':
        this.assembleUnary(Opcode.DEC);
        break;

      case 'CMP':
        this.assembleArithmetic(Opcode.CMP_R_R, Opcode.CMP_R_IMM);
        break;

      case 'AND':
        this.assembleArithmetic(Opcode.AND_R_R, Opcode.AND_R_IMM);
        break;

      case 'OR':
        this.assembleArithmetic(Opcode.OR_R_R, Opcode.OR_R_IMM);
        break;

      case 'XOR':
        this.assembleArithmetic(Opcode.XOR_R_R, Opcode.XOR_R_IMM);
        break;

      case 'NOT':
        this.assembleUnary(Opcode.NOT);
        break;

      case 'SHL':
        this.assembleUnary(Opcode.SHL);
        break;

      case 'SHR':
        this.assembleUnary(Opcode.SHR);
        break;

      case 'JMP':
        this.assembleJump(Opcode.JMP);
        break;

      case 'JZ':
        this.assembleJump(Opcode.JZ);
        break;

      case 'JNZ':
        this.assembleJump(Opcode.JNZ);
        break;

      case 'JC':
        this.assembleJump(Opcode.JC);
        break;

      case 'JNC':
        this.assembleJump(Opcode.JNC);
        break;

      case 'CALL':
        this.assembleJump(Opcode.CALL);
        break;

      case 'RET':
        this.emit(Opcode.RET);
        break;

      case 'HALT':
        this.emit(Opcode.HALT);
        break;

      default:
        throw new AssemblyError(
          `Unknown instruction: ${mnemonic}`,
          lineNum
        );
    }

    this.skipToNextLine();
  }

  private assembleLd(): void {
    const dest = this.expectRegister();
    this.expectComma();
    
    const next = this.peek();
    if (next.type === TokenType.REGISTER) {
      // LD reg, reg
      const src = this.expectRegister();
      this.emit(Opcode.LD_R_R, dest, src);
    } else if (next.type === TokenType.NUMBER) {
      // LD reg, #imm
      const value = this.expectNumber();
      this.emit(Opcode.LD_R_IMM, dest, value);
    } else {
      throw new AssemblyError('Expected register or immediate', next.line);
    }
  }

  private assembleSt(): void {
    const addr = this.expectNumber();
    this.expectComma();
    const reg = this.expectRegister();
    this.emit(Opcode.ST_MEM_R, addr & 0xFF, (addr >> 8) & 0xFF, reg);
  }

  private assemblePush(): void {
    const reg = this.expectRegister();
    this.emit(Opcode.PUSH, reg);
  }

  private assemblePop(): void {
    const reg = this.expectRegister();
    this.emit(Opcode.POP, reg);
  }

  private assembleArithmetic(regOpcode: Opcode, immOpcode: Opcode): void {
    const dest = this.expectRegister();
    this.expectComma();
    
    const next = this.peek();
    if (next.type === TokenType.REGISTER) {
      const src = this.expectRegister();
      this.emit(regOpcode, dest, src);
    } else {
      const value = this.expectNumber();
      this.emit(immOpcode, dest, value);
    }
  }

  private assembleUnary(opcode: Opcode): void {
    const reg = this.expectRegister();
    this.emit(opcode, reg);
  }

  private assembleJump(opcode: Opcode): void {
    const token = this.peek();
    
    if (token.type === TokenType.IDENTIFIER) {
      // Label reference
      const label = this.advance().value;
      this.emit(opcode);
      this.references.set(this.bytecode.length, label);
      this.emit(0, 0); // Placeholder for address
    } else {
      // Direct address
      const addr = this.expectNumber();
      this.emit(opcode, addr & 0xFF, (addr >> 8) & 0xFF);
    }
  }

  private estimateInstructionSize(mnemonic: string): number {
    // Rough estimate for first pass
    switch (mnemonic.toUpperCase()) {
      case 'NOP':
      case 'RET':
      case 'HALT':
        return 1;
      case 'LD':
      case 'ADD':
      case 'SUB':
      case 'CMP':
        return 3;
      case 'JMP':
      case 'CALL':
        return 3;
      default:
        return 2;
    }
  }

  private resolveReferences(): void {
    for (const [offset, label] of this.references.entries()) {
      const address = this.symbols.get(label);
      if (address === undefined) {
        throw new AssemblyError(`Undefined label: ${label}`, 0);
      }
      this.bytecode[offset] = address & 0xFF;
      this.bytecode[offset + 1] = (address >> 8) & 0xFF;
    }
  }

  // Helper methods
  private emit(...bytes: number[]): void {
    this.bytecode.push(...bytes);
  }

  private expectRegister(): number {
    const token = this.advance();
    if (token.type !== TokenType.REGISTER) {
      throw new AssemblyError('Expected register', token.line);
    }
    return Register[token.value as keyof typeof Register];
  }

  private expectNumber(): number {
    const token = this.advance();
    if (token.type !== TokenType.NUMBER) {
      throw new AssemblyError('Expected number', token.line);
    }
    // Detect base from prefix
    let base = 10;
    let value = token.value;
    if (value.startsWith('$')) {
      base = 16;
      value = value.slice(1);
    } else if (value.startsWith('#')) {
      value = value.slice(1);
    }
    return parseInt(value, base);
  }

  private expectComma(): void {
    const token = this.advance();
    if (token.type !== TokenType.COMMA) {
      throw new AssemblyError('Expected comma', token.line);
    }
  }

  private advance(): Token {
    if (!this.isAtEnd()) {
      this.current++;
    }
    return this.tokens[this.current - 1];
  }

  private peek(): Token {
    return this.tokens[this.current];
  }

  private peekNext(): Token | null {
    if (this.current + 1 >= this.tokens.length) {
      return null;
    }
    return this.tokens[this.current + 1];
  }

  private isAtEnd(): boolean {
    return this.peek().type === TokenType.EOF;
  }

  private skipNewlines(): void {
    while (this.peek().type === TokenType.NEWLINE) {
      this.advance();
    }
  }

  private skipToNextLine(): void {
    while (!this.isAtEnd() && this.peek().type !== TokenType.NEWLINE) {
      this.advance();
    }
    this.skipNewlines();
  }
}
