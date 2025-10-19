/**
 * CoderColossusussy Assembler - Lexer
 * 
 * Tokenizes assembly source code
 */

import { Token, TokenType, AssemblyError } from './types';

const REGISTERS = new Set(['A', 'B', 'C', 'D']);

/**
 * Assembly language lexer
 */
export class Lexer {
  private source: string;
  private tokens: Token[] = [];
  private current: number = 0;
  private line: number = 1;
  private column: number = 1;

  constructor(source: string) {
    this.source = source;
  }

  /**
   * Tokenize source code
   */
  tokenize(): Token[] {
    this.tokens = [];
    this.current = 0;
    this.line = 1;
    this.column = 1;

    while (!this.isAtEnd()) {
      this.scanToken();
    }

    this.addToken(TokenType.EOF, '');
    return this.tokens;
  }

  private isAtEnd(): boolean {
    return this.current >= this.source.length;
  }

  private advance(): string {
    const char = this.source[this.current];
    this.current++;
    this.column++;
    return char;
  }

  private peek(): string {
    if (this.isAtEnd()) return '\0';
    return this.source[this.current];
  }

  private peekNext(): string {
    if (this.current + 1 >= this.source.length) return '\0';
    return this.source[this.current + 1];
  }

  private scanToken(): void {
    const char = this.advance();

    switch (char) {
      case ' ':
      case '\t':
      case '\r':
        // Skip whitespace
        break;

      case '\n':
        this.addToken(TokenType.NEWLINE, '\n');
        this.line++;
        this.column = 1;
        break;

      case ',':
        this.addToken(TokenType.COMMA, ',');
        break;

      case ':':
        this.addToken(TokenType.COLON, ':');
        break;

      case ';':
        this.scanComment();
        break;

      case '"':
        this.scanString();
        break;

      case '#':
      case '$':
        this.scanNumber(char === '$' ? 16 : 10);
        break;

      default:
        if (this.isDigit(char)) {
          this.current--; // Back up
          this.column--;
          this.scanNumber(10);
        } else if (this.isAlpha(char)) {
          this.current--; // Back up
          this.column--;
          this.scanIdentifier();
        } else {
          throw new AssemblyError(
            `Unexpected character: '${char}'`,
            this.line,
            this.column
          );
        }
    }
  }

  private scanComment(): void {
    const start = this.column - 1;
    while (this.peek() !== '\n' && !this.isAtEnd()) {
      this.advance();
    }
    // Comments are ignored, not added to token stream
  }

  private scanString(): void {
    const startColumn = this.column - 1;
    let value = '';

    while (this.peek() !== '"' && !this.isAtEnd()) {
      if (this.peek() === '\n') {
        throw new AssemblyError('Unterminated string', this.line, startColumn);
      }
      value += this.advance();
    }

    if (this.isAtEnd()) {
      throw new AssemblyError('Unterminated string', this.line, startColumn);
    }

    this.advance(); // Closing "
    this.addToken(TokenType.STRING, value);
  }

  private scanNumber(base: number): void {
    const startColumn = this.column;
    
    if (base === 16 && this.peek() === '$') {
      this.advance(); // Skip $
    } else if (base === 10 && this.peek() === '#') {
      this.advance(); // Skip #
    }

    let value = '';
    while (this.isHexDigit(this.peek())) {
      value += this.advance();
    }

    if (value.length === 0) {
      throw new AssemblyError('Invalid number literal', this.line, startColumn);
    }

    const num = parseInt(value, base);
    if (isNaN(num)) {
      throw new AssemblyError('Invalid number literal', this.line, startColumn);
    }

    this.addToken(TokenType.NUMBER, value);
  }

  private scanIdentifier(): void {
    let value = '';
    while (this.isAlphaNumeric(this.peek()) || this.peek() === '_') {
      value += this.advance();
    }

    // Check if it's a register
    if (REGISTERS.has(value.toUpperCase())) {
      this.addToken(TokenType.REGISTER, value.toUpperCase());
    } else {
      this.addToken(TokenType.IDENTIFIER, value);
    }
  }

  private isDigit(char: string): boolean {
    return char >= '0' && char <= '9';
  }

  private isHexDigit(char: string): boolean {
    return (
      (char >= '0' && char <= '9') ||
      (char >= 'a' && char <= 'f') ||
      (char >= 'A' && char <= 'F')
    );
  }

  private isAlpha(char: string): boolean {
    return (
      (char >= 'a' && char <= 'z') ||
      (char >= 'A' && char <= 'Z') ||
      char === '_'
    );
  }

  private isAlphaNumeric(char: string): boolean {
    return this.isAlpha(char) || this.isDigit(char);
  }

  private addToken(type: TokenType, value: string): void {
    this.tokens.push({
      type,
      value,
      line: this.line,
      column: this.column - value.length,
    });
  }
}
