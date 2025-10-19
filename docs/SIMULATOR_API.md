# Simulator Package - Public API Reference

**Package:** `@codercolossusussy/simulator`  
**Version:** 0.1.0  
**Last Updated:** October 17, 2025

---

## Overview

The Simulator package provides a complete 8-bit computer simulation with CPU, memory, assembler, and execution control. This document covers the **public API** for integrating the simulator into your applications.

---

## Core Classes

### Simulator

Main orchestrator class for the 8-bit computer simulation.

```typescript
import { Simulator } from '@codercolossusussy/simulator';

const simulator = new Simulator();
```

#### Constructor

```typescript
new Simulator()
```

Creates a new simulator instance with:
- Fresh CPU (reset state)
- 64KB memory (all zeros)
- Empty I/O device registry

#### Methods

##### Program Loading

```typescript
loadProgram(program: Uint8Array, startAddress: number = 0): void
```

Load bytecode into memory at specified address. Automatically stops execution and resets CPU.

```typescript
const bytecode = new Uint8Array([0x01, 0x05, 0x00]); // MOV A, 5
simulator.loadProgram(bytecode, 0);
```

##### Execution Control

```typescript
step(): number
```

Execute a single instruction and return cycles used.

```typescript
const cycles = simulator.step(); // Execute one instruction
```

```typescript
run(): void
```

Start continuous execution at configured clock speed.

```typescript
simulator.run(); // Starts running
```

```typescript
stop(): void
pause(): void
```

Stop or pause execution. Both do the same thing (can be resumed with `run()`).

```typescript
simulator.stop();  // Halts execution
simulator.pause(); // Same as stop
```

```typescript
reset(): void
```

Reset CPU and memory to initial state.

```typescript
simulator.reset(); // Fresh start
```

##### State Access

```typescript
getCPUState(): CPUState
```

Get current CPU state snapshot.

```typescript
interface CPUState {
  registers: {
    A: number;    // General purpose (0-255)
    B: number;    // General purpose (0-255)
    C: number;    // General purpose (0-255)
    D: number;    // General purpose (0-255)
  };
  PC: number;     // Program Counter (0-65535)
  SP: number;     // Stack Pointer (0-65535)
  FLAGS: number;  // Flag register (bit field)
  cycles: number; // Total cycles executed
  halted: boolean; // Is CPU halted?
}

const state = simulator.getCPUState();
console.log(`A: ${state.registers.A}`);
console.log(`PC: 0x${state.PC.toString(16)}`);
```

```typescript
getMemoryBus(): MemoryBus
```

Get memory bus for direct memory access.

```typescript
const bus = simulator.getMemoryBus();
const value = bus.read(0x1000);    // Read from address
bus.write(0x2000, 0xFF);           // Write to address
```

```typescript
getSnapshot(): SimulatorState
```

Get complete state snapshot (CPU + memory) for save/load.

```typescript
const snapshot = simulator.getSnapshot();
// Save to file, database, etc.
```

```typescript
loadSnapshot(snapshot: SimulatorState): void
```

Restore simulator from snapshot.

```typescript
simulator.loadSnapshot(snapshot); // Restore saved state
```

##### Clock Control

```typescript
setClockSpeed(instructionsPerSecond: number): void
```

Set execution speed (1 - 1,000,000 Hz).

```typescript
simulator.setClockSpeed(1000); // 1 kHz
```

```typescript
getClockSpeed(): number
```

Get current clock speed.

```typescript
const hz = simulator.getClockSpeed();
```

##### State Queries

```typescript
isRunning(): boolean
```

Check if simulator is currently executing.

```typescript
if (simulator.isRunning()) {
  console.log('CPU is running');
}
```

```typescript
isHalted(): boolean
```

Check if CPU has executed HLT instruction.

```typescript
if (simulator.isHalted()) {
  console.log('Program finished');
}
```

```typescript
getMode(): ExecutionMode
```

Get current execution mode.

```typescript
enum ExecutionMode {
  STOPPED,
  RUNNING,
  STEPPING
}

const mode = simulator.getMode();
```

##### I/O Devices

```typescript
registerDevice(device: IODevice): void
```

Register an I/O device for memory-mapped I/O.

```typescript
const display = new DisplayDevice();
simulator.registerDevice(display);
```

```typescript
getMemoryBus(): MemoryBus
```

Get memory bus reference (also provides device access).

---

### Assembler

Assembly language compiler for converting source code to bytecode.

```typescript
import { Assembler } from '@codercolossusussy/simulator';

const assembler = new Assembler();
```

#### Methods

##### Assembly

```typescript
assemble(source: string): AssembledProgram
```

Compile assembly source code to bytecode. Throws `AssemblyError` on syntax errors.

```typescript
const source = `
  MOV A, 10
  MOV B, 20
  ADD A, B
  HLT
`;

try {
  const program = assembler.assemble(source);
  simulator.loadProgram(program.bytecode, 0);
} catch (error) {
  console.error('Assembly error:', error.message);
}
```

##### Return Type

```typescript
interface AssembledProgram {
  bytecode: Uint8Array;              // Machine code bytes
  symbols: Map<string, number>;      // Label addresses
  lineMap: Map<number, number>;      // Bytecode offset → source line
}
```

---

## Working with CPU State

### Reading Registers

```typescript
const state = simulator.getCPUState();

// General purpose registers
const a = state.registers.A;
const b = state.registers.B;
const c = state.registers.C;
const d = state.registers.D;

// Special registers
const pc = state.PC;  // Program Counter
const sp = state.SP;  // Stack Pointer
```

### Setting Registers

You cannot directly set registers via the public API. Instead:

1. **Modify state object before execution:**
```typescript
const state = simulator.getCPUState();
state.registers.A = 42;
// State is a reference, changes apply immediately
```

2. **Load program that sets registers:**
```typescript
const code = `MOV A, 42`;
const program = assembler.assemble(code);
simulator.loadProgram(program.bytecode, 0);
simulator.step(); // Execute MOV
```

### Reading CPU Flags

The FLAGS register is a bit field:

```typescript
const state = simulator.getCPUState();
const FLAGS = state.FLAGS;

const Z = (FLAGS & 0x01) !== 0;  // Bit 0: Zero flag
const C = (FLAGS & 0x02) !== 0;  // Bit 1: Carry flag
const N = (FLAGS & 0x04) !== 0;  // Bit 2: Negative flag
const O = (FLAGS & 0x08) !== 0;  // Bit 3: Overflow flag
const H = (FLAGS & 0x10) !== 0;  // Bit 4: Halt flag
```

#### Flag Meanings

| Bit | Name | Meaning |
|-----|------|---------|
| 0 | Zero (Z) | Last operation result was zero |
| 1 | Carry (C) | Arithmetic operation carried/borrowed |
| 2 | Negative (N) | Last result had bit 7 set (negative in signed) |
| 3 | Overflow (O) | Signed arithmetic overflow occurred |
| 4 | Halt (H) | CPU has halted (HLT instruction) |

---

## Working with Memory

### Reading Memory

```typescript
const bus = simulator.getMemoryBus();

// Read single byte
const value = bus.read(0x1000);

// Read range
const data: number[] = [];
for (let addr = 0x1000; addr < 0x1010; addr++) {
  data.push(bus.read(addr));
}
```

### Writing Memory

```typescript
const bus = simulator.getMemoryBus();

// Write single byte
bus.write(0x2000, 0xFF);

// Write array
const data = [0x01, 0x02, 0x03];
data.forEach((byte, i) => {
  bus.write(0x3000 + i, byte);
});
```

### Memory-Mapped I/O Regions

| Start | End | Purpose |
|-------|-----|---------|
| `0x0000` | `0xFEFE` | General RAM |
| `0xFEFF` | `0xFEFF` | Stack base (grows down) |
| `0xFF00` | `0xFFFF` | Memory-mapped I/O |

#### Display Memory (CRT)

The CRT display is mapped to `0xFF00 - 0xFFFF` (256 bytes).

```typescript
const bus = simulator.getMemoryBus();

// Write pixel data (bit-mapped format)
// Each byte represents 8 pixels (1 bit each)
bus.write(0xFF00, 0b11110000); // First 4 pixels on, next 4 off

// Read display memory
const displayStart = 0xFF00;
const displaySize = 256;
for (let i = 0; i < displaySize; i++) {
  const byte = bus.read(displayStart + i);
  // Process display data
}
```

---

## Complete Example

### Simple Program Execution

```typescript
import { Simulator, Assembler } from '@codercolossusussy/simulator';

// Create simulator and assembler
const simulator = new Simulator();
const assembler = new Assembler();

// Write assembly program
const source = `
  ; Add two numbers
  MOV A, 10
  MOV B, 20
  ADD A, B
  HLT
`;

// Assemble and load
const program = assembler.assemble(source);
simulator.loadProgram(program.bytecode, 0);

// Execute step-by-step
while (!simulator.isHalted()) {
  const cycles = simulator.step();
  const state = simulator.getCPUState();
  console.log(`PC: ${state.PC}, A: ${state.registers.A}, Cycles: ${cycles}`);
}

// Check result
const finalState = simulator.getCPUState();
console.log(`Result in A: ${finalState.registers.A}`); // Should be 30
```

### Memory-Mapped Display

```typescript
const simulator = new Simulator();
const assembler = new Assembler();

// Program to draw on display
const source = `
  ; Draw pattern to display
  MOV A, 0xFF        ; Full byte on
  MOV B, 0x00        ; Display start high byte
  MOV C, 0x00        ; Display start low byte (0xFF00)
  
loop:
  ; Write pattern
  MOV [BC], A
  
  ; Increment address
  INC C
  
  ; Check if done (256 bytes)
  CMP C, 0x00
  JNZ loop
  
  HLT
`;

const program = assembler.assemble(source);
simulator.loadProgram(program.bytecode, 0);
simulator.run();

// Wait for halt, then read display
setTimeout(() => {
  simulator.stop();
  
  const bus = simulator.getMemoryBus();
  for (let i = 0; i < 256; i++) {
    const byte = bus.read(0xFF00 + i);
    console.log(`Display[${i}] = 0x${byte.toString(16)}`);
  }
}, 1000);
```

### State Save/Load

```typescript
const simulator = new Simulator();

// Run some program
simulator.loadProgram(program.bytecode, 0);
simulator.run();

// Save state after 100ms
setTimeout(() => {
  const snapshot = simulator.getSnapshot();
  localStorage.setItem('simulator-state', JSON.stringify(snapshot));
  console.log('State saved');
}, 100);

// Later: restore state
const savedState = JSON.parse(localStorage.getItem('simulator-state'));
simulator.loadSnapshot(savedState);
console.log('State restored');
```

---

## Common Patterns

### Pattern: Safe Register Access

```typescript
function getRegister(simulator: Simulator, name: string): number {
  const state = simulator.getCPUState();
  
  switch (name.toUpperCase()) {
    case 'A': return state.registers.A;
    case 'B': return state.registers.B;
    case 'C': return state.registers.C;
    case 'D': return state.registers.D;
    case 'PC': return state.PC;
    case 'SP': return state.SP;
    default: throw new Error(`Unknown register: ${name}`);
  }
}
```

### Pattern: Flag Checking

```typescript
function getFlags(simulator: Simulator) {
  const state = simulator.getCPUState();
  const FLAGS = state.FLAGS;
  
  return {
    zero: (FLAGS & 0x01) !== 0,
    carry: (FLAGS & 0x02) !== 0,
    negative: (FLAGS & 0x04) !== 0,
    overflow: (FLAGS & 0x08) !== 0,
    halted: (FLAGS & 0x10) !== 0,
  };
}
```

### Pattern: Memory Range Reading

```typescript
function readMemoryRange(simulator: Simulator, start: number, length: number): Uint8Array {
  const bus = simulator.getMemoryBus();
  const data = new Uint8Array(length);
  
  for (let i = 0; i < length; i++) {
    data[i] = bus.read(start + i);
  }
  
  return data;
}
```

### Pattern: Execution with Timeout

```typescript
async function executeWithTimeout(
  simulator: Simulator,
  timeoutMs: number
): Promise<'completed' | 'timeout' | 'halted'> {
  return new Promise((resolve) => {
    const startTime = Date.now();
    
    const interval = setInterval(() => {
      if (simulator.isHalted()) {
        clearInterval(interval);
        resolve('halted');
        return;
      }
      
      if (Date.now() - startTime > timeoutMs) {
        clearInterval(interval);
        simulator.stop();
        resolve('timeout');
        return;
      }
      
      simulator.step();
    }, 1);
  });
}
```

---

## Error Handling

### Assembly Errors

```typescript
import { AssemblyError } from '@codercolossusussy/simulator';

try {
  const program = assembler.assemble(source);
} catch (error) {
  if (error instanceof AssemblyError) {
    console.error(`Line ${error.line}: ${error.message}`);
  } else {
    console.error('Unexpected error:', error);
  }
}
```

### Runtime Errors

The simulator itself doesn't throw exceptions during execution. Instead:
- Invalid opcodes: CPU may behave unpredictably
- Memory access: All addresses are valid (64KB wraps around)
- Stack overflow: No automatic detection (check SP manually)

---

## Performance Considerations

### Efficient State Access

```typescript
// ❌ Inefficient - creates new state object each time
for (let i = 0; i < 1000; i++) {
  const a = simulator.getCPUState().registers.A;
}

// ✅ Efficient - cache state object
const state = simulator.getCPUState();
for (let i = 0; i < 1000; i++) {
  const a = state.registers.A;
}
```

### Batched Memory Operations

```typescript
// ❌ Slow - many individual reads
const data = [];
for (let i = 0; i < 1000; i++) {
  data.push(simulator.getMemoryBus().read(i));
}

// ✅ Fast - cache bus reference
const bus = simulator.getMemoryBus();
const data = [];
for (let i = 0; i < 1000; i++) {
  data.push(bus.read(i));
}
```

---

## Best Practices

1. **Always use public APIs** - Never access private properties
2. **Cache references** - Store `getCPUState()` and `getMemoryBus()` results
3. **Check halt state** - Always check `isHalted()` in execution loops
4. **Handle assembly errors** - Wrap `assemble()` in try-catch
5. **Use snapshots** - Save state regularly for undo/replay features
6. **Respect memory regions** - Don't write to display memory during execution
7. **Monitor cycles** - Track `state.cycles` to prevent infinite loops

---

## Migration from Direct Access

If you have code accessing private properties, migrate like this:

### Before (❌ Incorrect)
```typescript
const a = simulator.cpu.getRegister('A');
const mem = simulator.cpu.memory.read(0x1000);
const running = simulator.cpu.isRunning;
simulator.cpu.setRegister('B', 42);
```

### After (✅ Correct)
```typescript
const state = simulator.getCPUState();
const a = state.registers.A;
const bus = simulator.getMemoryBus();
const mem = bus.read(0x1000);
const running = !simulator.isHalted();

// For setting registers, modify state object or load program:
state.registers.B = 42;
```

---

## Support

For issues, questions, or contributions:
- GitHub Issues: [Create an issue](https://github.com/yourusername/codercolossusussy/issues)
- Documentation: [Full project docs](../docs/)
- Assembly Reference: [ASSEMBLY_LANGUAGE.md](../docs/ASSEMBLY_LANGUAGE.md)
- CPU Architecture: [CPU_ARCHITECTURE.md](../docs/CPU_ARCHITECTURE.md)

---

**Last Updated:** October 17, 2025  
**Package Version:** 0.1.0  
**Compatibility:** Node.js 18+, TypeScript 5.0+
