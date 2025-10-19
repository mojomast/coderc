/**
 * CoderColossusussy Assembler - Types
 * 
 * Token and AST definitions for assembly language
 */

export enum TokenType {
  // Literals
  IDENTIFIER = 'IDENTIFIER',
  NUMBER = 'NUMBER',
  STRING = 'STRING',
  
  // Registers
  REGISTER = 'REGISTER',
  
  // Symbols
  COMMA = 'COMMA',
  COLON = 'COLON',
  NEWLINE = 'NEWLINE',
  
  // Special
  COMMENT = 'COMMENT',
  EOF = 'EOF',
}

export interface Token {
  type: TokenType;
  value: string;
  line: number;
  column: number;
}

export enum ASTNodeType {
  PROGRAM = 'PROGRAM',
  INSTRUCTION = 'INSTRUCTION',
  LABEL = 'LABEL',
  DIRECTIVE = 'DIRECTIVE',
}

export interface ASTNode {
  type: ASTNodeType;
  line: number;
}

export interface ProgramNode extends ASTNode {
  type: ASTNodeType.PROGRAM;
  statements: StatementNode[];
}

export type StatementNode = InstructionNode | LabelNode | DirectiveNode;

export interface InstructionNode extends ASTNode {
  type: ASTNodeType.INSTRUCTION;
  mnemonic: string;
  operands: OperandNode[];
}

export interface LabelNode extends ASTNode {
  type: ASTNodeType.LABEL;
  name: string;
}

export interface DirectiveNode extends ASTNode {
  type: ASTNodeType.DIRECTIVE;
  name: string;
  args: (string | number)[];
}

export type OperandNode = RegisterOperand | ImmediateOperand | AddressOperand | LabelOperand;

export interface RegisterOperand {
  kind: 'register';
  register: string;
}

export interface ImmediateOperand {
  kind: 'immediate';
  value: number;
}

export interface AddressOperand {
  kind: 'address';
  address: number;
}

export interface LabelOperand {
  kind: 'label';
  label: string;
}

/**
 * Assembled program output
 */
export interface AssembledProgram {
  bytecode: Uint8Array;
  symbols: Map<string, number>;
  lineMap: Map<number, number>; // bytecode offset -> source line
}

/**
 * Assembly error
 */
export class AssemblyError extends Error {
  constructor(
    message: string,
    public line: number,
    public column?: number
  ) {
    super(`Line ${line}: ${message}`);
    this.name = 'AssemblyError';
  }
}
