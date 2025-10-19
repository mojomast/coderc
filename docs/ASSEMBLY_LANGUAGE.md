# CoderColossusussy Assembly Language Reference

## Syntax Overview

The CoderColossusussy assembler uses a simple, readable syntax inspired by classic 8-bit systems.

### Basic Structure

```asm
; Comments start with semicolon
label:              ; Labels end with colon
    INSTRUCTION operand1, operand2
    INSTRUCTION operand
```

## Number Formats

```asm
42          ; Decimal
$2A         ; Hexadecimal (starts with $)
#42         ; Decimal immediate (optional # prefix)
```

## Registers

Four 8-bit general purpose registers:
- `A` - Accumulator (primary register)
- `B`, `C`, `D` - General purpose

## Instructions

### Data Movement

#### Load Immediate
```asm
LD A, 42        ; A = 42
LD B, $FF       ; B = 255 (0xFF)
```

#### Register Copy
```asm
LD A, B         ; A = B
LD C, D         ; C = D
```

#### Memory Access
```asm
LD A, [0x1000]  ; A = memory[0x1000]
ST 0x2000, B    ; memory[0x2000] = B
```

#### Stack Operations
```asm
PUSH A          ; Push A to stack
POP B           ; Pop from stack to B
```

### Arithmetic

```asm
ADD A, B        ; A = A + B
ADD A, 5        ; A = A + 5
SUB A, B        ; A = A - B
SUB C, 10       ; C = C - 10
INC A           ; A = A + 1
DEC B           ; B = B - 1
```

### Logic Operations

```asm
AND A, B        ; A = A & B
AND A, $0F      ; A = A & 0x0F (mask lower nibble)
OR A, B         ; A = A | B
XOR A, B        ; A = A ^ B
NOT A           ; A = ~A
SHL A           ; A = A << 1 (shift left)
SHR B           ; B = B >> 1 (shift right)
```

### Comparison and Branching

```asm
CMP A, B        ; Compare A and B (sets flags)
CMP A, 10       ; Compare A with 10

JMP label       ; Always jump to label
JZ label        ; Jump if zero (Z flag set)
JNZ label       ; Jump if not zero
JC label        ; Jump if carry set
JNC label       ; Jump if carry not set
```

### Subroutines

```asm
CALL function   ; Call subroutine
RET             ; Return from subroutine
```

### Program Control

```asm
NOP             ; No operation (wait one cycle)
HALT            ; Stop execution
```

## Programming Examples

### Example 1: Simple Loop

Count from 0 to 10:

```asm
start:
    LD A, 0         ; Initialize counter
    LD B, 10        ; Set limit

loop:
    INC A           ; Increment counter
    CMP A, B        ; Compare with limit
    JNZ loop        ; Continue if not equal
    
    HALT            ; Stop when done
```

### Example 2: Addition

Add two numbers:

```asm
    LD A, 42        ; First number
    LD B, 17        ; Second number
    ADD A, B        ; A = A + B (result in A)
    HALT
```

### Example 3: Factorial

Calculate factorial of 5:

```asm
; Factorial of N
start:
    LD A, 5         ; N = 5
    LD B, 1         ; Result = 1
    
factorial_loop:
    CMP A, 1        ; Is A == 1?
    JZ done         ; If yes, we're done
    
    ; Multiply B by A (simplified - uses repeated addition)
    PUSH A          ; Save A
    LD C, B         ; Copy B to C
    LD B, 0         ; Clear B
    
multiply:
    ADD B, C        ; B = B + C
    DEC A           ; A--
    CMP A, 1        ; Check if A == 1
    JNZ multiply    ; Continue multiplying
    
    POP A           ; Restore A
    DEC A           ; N--
    JMP factorial_loop
    
done:
    HALT            ; Result is in B
```

### Example 4: Subroutine

Function to double a number:

```asm
main:
    LD A, 21        ; Number to double
    CALL double     ; Call function
    HALT            ; Result in A

double:
    PUSH B          ; Save B
    LD B, A         ; Copy A to B
    ADD A, B        ; A = A + B (A * 2)
    POP B           ; Restore B
    RET             ; Return to caller
```

### Example 5: Bit Manipulation

Extract and test specific bits:

```asm
    LD A, $B5       ; A = 10110101
    
    ; Test bit 2
    LD B, A
    AND B, $04      ; B = A & 00000100
    CMP B, 0
    JZ bit2_clear
    ; Bit 2 is set
    JMP continue

bit2_clear:
    ; Bit 2 is clear

continue:
    ; Set bit 3
    OR A, $08       ; A = A | 00001000
    
    ; Clear bit 5
    AND A, $DF      ; A = A & 11011111
    
    HALT
```

### Example 6: Memory Copy

Copy 16 bytes from one location to another:

```asm
; Copy 16 bytes from 0x1000 to 0x2000
start:
    LD A, 16        ; Counter
    LD B, 0         ; Offset
    
copy_loop:
    LD C, [0x1000]  ; Read source (simplified)
    ST 0x2000, C    ; Write destination (simplified)
    
    INC B           ; Increment offset
    DEC A           ; Decrement counter
    JNZ copy_loop   ; Continue if not done
    
    HALT
```

### Example 7: Conditional Logic

Maximum of two numbers:

```asm
; Find max(A, B) and store in A
start:
    LD A, 42
    LD B, 37
    
    CMP A, B        ; Compare A and B
    JC b_is_larger  ; If A < B (carry set), B is larger
    
    ; A >= B, A is already the max
    JMP done
    
b_is_larger:
    LD A, B         ; A = B
    
done:
    HALT            ; Max is in A
```

## Programming Patterns

### Pattern: Delay Loop

```asm
delay:
    LD A, 255
delay_loop:
    DEC A
    JNZ delay_loop
    RET
```

### Pattern: Clear Memory Range

```asm
clear_memory:
    LD A, 0         ; Value to write
    LD B, 100       ; Number of bytes
clear_loop:
    ST 0x1000, A    ; Write zero (address needs offset)
    DEC B
    JNZ clear_loop
    RET
```

### Pattern: Shift and Rotate

```asm
; Multiply by 2
    SHL A           ; A = A << 1

; Divide by 2
    SHR A           ; A = A >> 1

; Multiply by 4
    SHL A
    SHL A           ; A = A << 2
```

## Best Practices

### 1. Use Meaningful Labels
```asm
; Good
game_loop:
    CALL update_enemies
    CALL draw_screen
    JMP game_loop

; Bad
loop1:
    CALL sub1
    CALL sub2
    JMP loop1
```

### 2. Comment Your Code
```asm
; Calculate (A * 2) + B
    SHL A           ; A = A * 2
    ADD A, B        ; A = A + B
```

### 3. Preserve Registers in Functions
```asm
my_function:
    PUSH B          ; Save registers we'll use
    PUSH C
    
    ; ... function code ...
    
    POP C           ; Restore in reverse order
    POP B
    RET
```

### 4. Use Constants for Magic Numbers
```asm
; Define at start
; SCREEN_WIDTH = 320
; SCREEN_HEIGHT = 240

; Use in code
    LD A, 320       ; Screen width
    LD B, 240       ; Screen height
```

## Memory-Mapped I/O

### Reading Keyboard
```asm
read_key:
    LD A, [0xFF00]  ; Read key from keyboard buffer
    CMP A, 0        ; Check if key pressed
    JZ no_key
    ; Process key in A
no_key:
    RET
```

### Display Output
```asm
set_pixel:
    LD A, 255       ; White pixel
    ST 0xFF10, A    ; Write to display
    RET
```

## Debugging Tips

1. **Use HALT strategically** - Place HALT instructions at key points to stop and inspect state
2. **Test small sections** - Write and test small code blocks before combining
3. **Check flags** - Remember that CMP, ADD, SUB modify flags
4. **Watch the stack** - Ensure PUSH/POP are balanced
5. **Validate addresses** - Ensure memory accesses are within bounds

## Advanced Techniques

### Indirect Addressing (Future)
```asm
; Currently not supported, but reserved for future:
; LD A, [B]      ; A = memory[B]
```

### Interrupts (Future)
```asm
; Interrupt handling reserved for Phase 3+
```

## Error Messages

Common assembler errors:

- `Unknown instruction` - Typo or unsupported instruction
- `Expected register` - Register name required (A, B, C, D)
- `Expected number` - Numeric value required
- `Undefined label` - Label referenced but never defined
- `Unterminated string` - Missing closing quote

## Quick Reference Card

```
Data: LD, ST, PUSH, POP
Math: ADD, SUB, INC, DEC, CMP
Logic: AND, OR, XOR, NOT, SHL, SHR
Jump: JMP, JZ, JNZ, JC, JNC
Call: CALL, RET
Misc: NOP, HALT
```

---

**See Also**: [CPU_ARCHITECTURE.md](./CPU_ARCHITECTURE.md) for detailed instruction set reference.
