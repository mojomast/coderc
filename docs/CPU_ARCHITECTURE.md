# CoderColossusussy 8-Bit Computer - CPU Architecture

## Overview

The CoderColossusussy features a custom 8-bit CPU designed for retro programming challenges and educational purposes. The CPU provides a simple yet complete instruction set suitable for writing games, demos, and algorithmic challenges.

## Registers

### General Purpose Registers
- **A** - Accumulator (8-bit)
- **B** - General purpose (8-bit)  
- **C** - General purpose (8-bit)
- **D** - General purpose (8-bit)

### Special Registers
- **PC** - Program Counter (16-bit) - Points to next instruction
- **SP** - Stack Pointer (16-bit) - Points to top of stack
- **FLAGS** - Status flags (8-bit)

## Status Flags

The FLAGS register contains the following bits:

| Bit | Flag | Description |
|-----|------|-------------|
| 0   | Z    | Zero - Set when result is zero |
| 1   | C    | Carry - Set when arithmetic carry/borrow occurs |
| 2   | N    | Negative - Set when bit 7 of result is 1 |
| 3   | V    | Overflow - Set when signed overflow occurs |
| 7   | H    | Halt - Set when CPU is halted |

## Memory Map

The system provides 64KB of addressable memory:

```
0x0000 - 0xFEFF : General Purpose RAM (65,280 bytes)
0xFEFF - 0xFF00 : Stack Area (256 bytes)
0xFF00 - 0xFFFF : Memory-Mapped I/O (256 bytes)
```

### I/O Memory Map

| Address Range | Device | Description |
|---------------|--------|-------------|
| 0xFF00-0xFF0F | Keyboard | Keyboard input buffer |
| 0xFF10-0xFF2F | Display | Display control registers |
| 0xFF30-0xFF3F | Timer | Timer and clock registers |
| 0xFF40-0xFFFF | Reserved | Future expansion |

## Instruction Set

### Data Movement Instructions

| Opcode | Mnemonic | Operands | Cycles | Description |
|--------|----------|----------|--------|-------------|
| 0x00   | NOP      | -        | 1      | No operation |
| 0x01   | LD       | Reg, #Imm | 2     | Load immediate into register |
| 0x02   | LD       | Reg, Reg | 1      | Copy register to register |
| 0x03   | LD       | Reg, [Addr] | 3   | Load from memory |
| 0x04   | ST       | [Addr], Reg | 3   | Store to memory |
| 0x05   | PUSH     | Reg      | 2      | Push register to stack |
| 0x06   | POP      | Reg      | 2      | Pop from stack to register |

### Arithmetic Instructions

| Opcode | Mnemonic | Operands | Cycles | Description |
|--------|----------|----------|--------|-------------|
| 0x10   | ADD      | Reg, Reg | 1      | Add registers |
| 0x11   | ADD      | Reg, #Imm | 2     | Add immediate |
| 0x12   | SUB      | Reg, Reg | 1      | Subtract registers |
| 0x13   | SUB      | Reg, #Imm | 2     | Subtract immediate |
| 0x14   | INC      | Reg      | 1      | Increment register |
| 0x15   | DEC      | Reg      | 1      | Decrement register |
| 0x16   | CMP      | Reg, Reg | 1      | Compare registers (sets flags) |
| 0x17   | CMP      | Reg, #Imm | 2     | Compare with immediate |

### Logical Instructions

| Opcode | Mnemonic | Operands | Cycles | Description |
|--------|----------|----------|--------|-------------|
| 0x20   | AND      | Reg, Reg | 1      | Bitwise AND |
| 0x21   | AND      | Reg, #Imm | 2     | Bitwise AND with immediate |
| 0x22   | OR       | Reg, Reg | 1      | Bitwise OR |
| 0x23   | OR       | Reg, #Imm | 2     | Bitwise OR with immediate |
| 0x24   | XOR      | Reg, Reg | 1      | Bitwise XOR |
| 0x25   | XOR      | Reg, #Imm | 2     | Bitwise XOR with immediate |
| 0x26   | NOT      | Reg      | 1      | Bitwise NOT |
| 0x27   | SHL      | Reg      | 1      | Shift left (logical) |
| 0x28   | SHR      | Reg      | 1      | Shift right (logical) |

### Control Flow Instructions

| Opcode | Mnemonic | Operands | Cycles | Description |
|--------|----------|----------|--------|-------------|
| 0x30   | JMP      | Addr/Label | 2    | Unconditional jump |
| 0x31   | JZ       | Addr/Label | 2    | Jump if zero (Z=1) |
| 0x32   | JNZ      | Addr/Label | 2    | Jump if not zero (Z=0) |
| 0x33   | JC       | Addr/Label | 2    | Jump if carry (C=1) |
| 0x34   | JNC      | Addr/Label | 2    | Jump if no carry (C=0) |
| 0x35   | CALL     | Addr/Label | 3    | Call subroutine |
| 0x36   | RET      | -        | 2      | Return from subroutine |
| 0xFF   | HALT     | -        | 1      | Halt execution |

## Instruction Encoding

Instructions are encoded in 1-3 bytes:

```
[Opcode] [Operand1] [Operand2]
```

### Examples:

```
LD A, #42       → 0x01 0x00 0x2A
ADD A, B        → 0x10 0x00 0x01
JMP 0x0100      → 0x30 0x00 0x01
```

## Execution Cycle

1. **Fetch** - Read opcode from memory at PC
2. **Decode** - Determine instruction and operands
3. **Execute** - Perform operation
4. **Update** - Increment PC and cycle counter

Each instruction takes 1-3 cycles depending on complexity. The actual execution time depends on the configured clock speed (default: 1000 instructions/second).

## Stack Operations

The stack grows downward from 0xFEFF:

```
PUSH A:
  1. Write A to address in SP
  2. Decrement SP

POP A:
  1. Increment SP
  2. Read value at SP into A
```

## Addressing Modes

### Immediate
Value is in the instruction:
```asm
LD A, 42
```

### Register
Value is in a register:
```asm
LD A, B
```

### Direct
Address is in the instruction:
```asm
LD A, [0x1000]
```

## Performance Characteristics

- **Clock Speed**: Configurable (1-1,000,000 instructions/second)
- **Instruction Mix**: 1-cycle (simple) to 3-cycle (memory access)
- **Memory Bandwidth**: 1 byte per cycle
- **Stack Depth**: ~256 bytes (128 16-bit addresses)

## Example Program Flow

```asm
start:
    LD A, 0        ; A = 0
    LD B, 10       ; B = 10
loop:
    INC A          ; A++
    DEC B          ; B--
    JNZ loop       ; if B != 0, jump to loop
    HALT           ; stop
```

This program counts from 0 to 10 and then halts.

## Interrupt System

*Note: Interrupts are not yet implemented in Phase 2. Reserved for future expansion.*

## Debug Interface

The simulator provides the following debug capabilities:

- Read/write all registers
- Read/write memory
- Set breakpoints
- Step through instructions
- View instruction history
- Monitor flag changes

---

**Next**: See [ASSEMBLY_LANGUAGE.md](./ASSEMBLY_LANGUAGE.md) for assembly syntax and programming examples.
