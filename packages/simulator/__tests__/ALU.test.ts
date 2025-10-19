import { ALU } from '../src/ALU';

describe('ALU', () => {
  let alu: ALU;

  beforeEach(() => {
    alu = new ALU();
  });

  describe('ADD Operation', () => {
    test('should add two numbers correctly', () => {
      const result = alu.add(5, 10);
      expect(result.result).toBe(15);
      expect(result.flags.Z).toBe(false);
      expect(result.flags.C).toBe(false);
    });

    test('should set Zero flag when result is zero', () => {
      const result = alu.add(0, 0);
      expect(result.result).toBe(0);
      expect(result.flags.Z).toBe(true);
    });

    test('should set Carry flag on overflow', () => {
      const result = alu.add(255, 1); // 0xFF + 1 = 0x100 (overflow)
      expect(result.result).toBe(0); // Wraps to 0
      expect(result.flags.C).toBe(true);
    });

    test('should handle carry with large numbers', () => {
      const result = alu.add(200, 100); // 300 > 255
      expect(result.result).toBe(44); // 300 % 256 = 44
      expect(result.flags.C).toBe(true);
    });
  });

  describe('SUB Operation', () => {
    test('should subtract two numbers correctly', () => {
      const result = alu.sub(10, 5);
      expect(result.result).toBe(5);
      expect(result.flags.Z).toBe(false);
      expect(result.flags.C).toBe(false);
      expect(result.flags.N).toBe(false);
    });

    test('should set Zero flag when result is zero', () => {
      const result = alu.sub(5, 5);
      expect(result.result).toBe(0);
      expect(result.flags.Z).toBe(true);
    });

    test('should set Carry flag on underflow', () => {
      const result = alu.sub(5, 10);
      expect(result.flags.C).toBe(true); // Borrow occurred
    });

    test('should set Negative flag for negative results', () => {
      const result = alu.sub(5, 10);
      expect(result.flags.N).toBe(true);
    });
  });

  describe('AND Operation', () => {
    test('should perform bitwise AND correctly', () => {
      const result = alu.and(0b11110000, 0b10101010);
      expect(result.result).toBe(0b10100000);
      expect(result.flags.Z).toBe(false);
    });

    test('should set Zero flag when result is zero', () => {
      const result = alu.and(0b11110000, 0b00001111);
      expect(result.result).toBe(0);
      expect(result.flags.Z).toBe(true);
    });
  });

  describe('OR Operation', () => {
    test('should perform bitwise OR correctly', () => {
      const result = alu.or(0b11110000, 0b00001111);
      expect(result.result).toBe(0b11111111);
      expect(result.flags.Z).toBe(false);
    });

    test('should set Zero flag when both operands are zero', () => {
      const result = alu.or(0, 0);
      expect(result.result).toBe(0);
      expect(result.flags.Z).toBe(true);
    });
  });

  describe('XOR Operation', () => {
    test('should perform bitwise XOR correctly', () => {
      const result = alu.xor(0b11110000, 0b10101010);
      expect(result.result).toBe(0b01011010);
      expect(result.flags.Z).toBe(false);
    });

    test('should set Zero flag when operands are equal', () => {
      const result = alu.xor(0b10101010, 0b10101010);
      expect(result.result).toBe(0);
      expect(result.flags.Z).toBe(true);
    });
  });

  describe('INC Operation', () => {
    test('should increment value correctly', () => {
      const result = alu.inc(10);
      expect(result.result).toBe(11);
      expect(result.flags.Z).toBe(false);
    });

    test('should wrap at 255', () => {
      const result = alu.inc(255);
      expect(result.result).toBe(0);
      expect(result.flags.Z).toBe(true);
      expect(result.flags.C).toBe(true);
    });
  });

  describe('DEC Operation', () => {
    test('should decrement value correctly', () => {
      const result = alu.dec(10);
      expect(result.result).toBe(9);
      expect(result.flags.Z).toBe(false);
    });

    test('should set Zero flag when result is zero', () => {
      const result = alu.dec(1);
      expect(result.result).toBe(0);
      expect(result.flags.Z).toBe(true);
    });

    test('should wrap at zero', () => {
      const result = alu.dec(0);
      expect(result.result).toBe(255);
      expect(result.flags.C).toBe(true);
    });
  });

  describe('SHL Operation (Shift Left)', () => {
    test('should shift bits left correctly', () => {
      const result = alu.shl(0b00001111, 2);
      expect(result.result).toBe(0b00111100);
    });

    test('should set Carry flag when bit 7 is shifted out', () => {
      const result = alu.shl(0b10000000, 1);
      expect(result.flags.C).toBe(true);
      expect(result.result).toBe(0);
    });
  });

  describe('SHR Operation (Shift Right)', () => {
    test('should shift bits right correctly', () => {
      const result = alu.shr(0b11110000, 2);
      expect(result.result).toBe(0b00111100);
    });

    test('should set Carry flag when bit 0 is shifted out', () => {
      const result = alu.shr(0b00000001, 1);
      expect(result.flags.C).toBe(true);
      expect(result.result).toBe(0);
    });
  });

  describe('CMP Operation (Compare)', () => {
    test('should set Zero flag when values are equal', () => {
      const result = alu.cmp(42, 42);
      expect(result.flags.Z).toBe(true);
      expect(result.flags.N).toBe(false);
      expect(result.flags.C).toBe(false);
    });

    test('should set Negative flag when first < second', () => {
      const result = alu.cmp(10, 20);
      expect(result.flags.N).toBe(true);
      expect(result.flags.Z).toBe(false);
    });

    test('should set Carry flag when first < second', () => {
      const result = alu.cmp(10, 20);
      expect(result.flags.C).toBe(true);
    });
  });
});
