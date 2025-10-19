import { CPU } from '../src/CPU';
import { ALU } from '../src/ALU';

describe('CPU', () => {
  let cpu: CPU;
  let alu: ALU;

  beforeEach(() => {
    alu = new ALU();
    cpu = new CPU(alu);
  });

  describe('Register Operations', () => {
    test('should initialize registers to zero', () => {
      expect(cpu.getRegister('A')).toBe(0);
      expect(cpu.getRegister('B')).toBe(0);
      expect(cpu.getRegister('C')).toBe(0);
      expect(cpu.getRegister('D')).toBe(0);
    });

    test('should set and get register values', () => {
      cpu.setRegister('A', 0x42);
      expect(cpu.getRegister('A')).toBe(0x42);

      cpu.setRegister('B', 0xFF);
      expect(cpu.getRegister('B')).toBe(0xFF);
    });

    test('should wrap register values to 8 bits', () => {
      cpu.setRegister('A', 0x1FF); // 511 in decimal
      expect(cpu.getRegister('A')).toBe(0xFF); // Should wrap to 255
    });

    test('should handle 16-bit PC register', () => {
      cpu.setPC(0x1234);
      expect(cpu.getPC()).toBe(0x1234);
    });

    test('should handle 16-bit SP register', () => {
      cpu.setSP(0xFFFF);
      expect(cpu.getSP()).toBe(0xFFFF);
    });
  });

  describe('FLAGS Register', () => {
    test('should initialize FLAGS to zero', () => {
      const flags = cpu.getFlags();
      expect(flags.Z).toBe(false);
      expect(flags.C).toBe(false);
      expect(flags.N).toBe(false);
      expect(flags.O).toBe(false);
      expect(flags.H).toBe(false);
    });

    test('should set Zero flag correctly', () => {
      cpu.setFlags({ Z: true, C: false, N: false, O: false, H: false });
      expect(cpu.getFlags().Z).toBe(true);
    });

    test('should set Carry flag correctly', () => {
      cpu.setFlags({ Z: false, C: true, N: false, O: false, H: false });
      expect(cpu.getFlags().C).toBe(true);
    });

    test('should set multiple flags at once', () => {
      cpu.setFlags({ Z: true, C: true, N: false, O: false, H: false });
      const flags = cpu.getFlags();
      expect(flags.Z).toBe(true);
      expect(flags.C).toBe(true);
    });
  });

  describe('PC/SP Operations', () => {
    test('should increment PC', () => {
      cpu.setPC(0x1000);
      cpu.incrementPC(1);
      expect(cpu.getPC()).toBe(0x1001);

      cpu.incrementPC(10);
      expect(cpu.getPC()).toBe(0x100B);
    });

    test('should decrement SP', () => {
      cpu.setSP(0xFFFF);
      cpu.decrementSP(1);
      expect(cpu.getSP()).toBe(0xFFFE);

      cpu.decrementSP(10);
      expect(cpu.getSP()).toBe(0xFFF4);
    });

    test('should increment SP', () => {
      cpu.setSP(0x1000);
      cpu.incrementSP(1);
      expect(cpu.getSP()).toBe(0x1001);
    });
  });

  describe('Cycle Counting', () => {
    test('should start with zero cycles', () => {
      expect(cpu.getCycles()).toBe(0);
    });

    test('should increment cycle count', () => {
      cpu.addCycles(5);
      expect(cpu.getCycles()).toBe(5);

      cpu.addCycles(10);
      expect(cpu.getCycles()).toBe(15);
    });

    test('should reset cycle count', () => {
      cpu.addCycles(100);
      cpu.reset();
      expect(cpu.getCycles()).toBe(0);
    });
  });

  describe('Reset', () => {
    test('should reset all registers to zero', () => {
      cpu.setRegister('A', 0xFF);
      cpu.setRegister('B', 0xAA);
      cpu.setPC(0x1234);
      cpu.setSP(0x5678);

      cpu.reset();

      expect(cpu.getRegister('A')).toBe(0);
      expect(cpu.getRegister('B')).toBe(0);
      expect(cpu.getPC()).toBe(0);
      expect(cpu.getSP()).toBe(0xFFFF); // SP typically starts at top of stack
    });

    test('should reset all flags', () => {
      cpu.setFlags({ Z: true, C: true, N: true, O: true, H: true });
      cpu.reset();

      const flags = cpu.getFlags();
      expect(flags.Z).toBe(false);
      expect(flags.C).toBe(false);
      expect(flags.N).toBe(false);
      expect(flags.O).toBe(false);
      expect(flags.H).toBe(false);
    });
  });
});
