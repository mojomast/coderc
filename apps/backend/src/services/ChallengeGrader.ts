/**
 * ChallengeGrader - Automated challenge grading system
 * 
 * Features:
 * - Executes assembly code in isolated simulator instances
 * - Compares outputs against expected test cases
 * - Calculates scores based on correctness and performance
 * - Handles timeouts and resource limits
 */

import { Simulator, Assembler } from '@codercolossusussy/simulator';
import { SubmissionStatus } from '@prisma/client';

export interface TestCase {
  id: string;
  input: {
    registers?: Record<string, number>;
    memory?: Array<{ address: number; value: number }>;
    stack?: number[];
  };
  expected: {
    registers?: Record<string, number>;
    memory?: Array<{ address: number; value: number }>;
    flags?: Record<string, boolean>;
    output?: string;
  };
  description?: string;
}

export interface GradingConstraints {
  maxCycles?: number;
  maxMemoryUsage?: number;
  timeoutMs?: number;
}

export interface TestResult {
  testCaseId: string;
  passed: boolean;
  actualOutput?: any;
  expectedOutput?: any;
  executionTime: number;
  cyclesUsed: number;
  memoryUsed: number;
  error?: string;
}

export interface GradingResult {
  status: SubmissionStatus;
  score: number;
  totalTests: number;
  passedTests: number;
  failedTests: number;
  testResults: TestResult[];
  executionTime: number;
  memoryUsed: number;
  error?: string;
}

export class ChallengeGrader {
  /**
   * Grade a submission against challenge test cases
   */
  static async gradeSubmission(
    code: string,
    testCases: TestCase[],
    constraints: GradingConstraints = {}
  ): Promise<GradingResult> {
    const startTime = Date.now();
    const testResults: TestResult[] = [];
    let passedTests = 0;
    let failedTests = 0;
    let maxMemoryUsed = 0;

    // Default constraints
    const maxCycles = constraints.maxCycles || 1000000; // 1M cycles
    const timeoutMs = constraints.timeoutMs || 5000; // 5 seconds
    const maxMemoryUsage = constraints.maxMemoryUsage || 65536; // 64KB

    try {
      // Run each test case
      for (const testCase of testCases) {
        const testResult = await this.runTestCase(
          code,
          testCase,
          { maxCycles, timeoutMs, maxMemoryUsage }
        );

        testResults.push(testResult);
        
        if (testResult.passed) {
          passedTests++;
        } else {
          failedTests++;
        }

        maxMemoryUsed = Math.max(maxMemoryUsed, testResult.memoryUsed);
      }

      const executionTime = Date.now() - startTime;
      const score = this.calculateScore(passedTests, testCases.length, testResults);

      // Determine final status
      let status: SubmissionStatus;
      if (passedTests === testCases.length) {
        status = SubmissionStatus.ACCEPTED;
      } else if (failedTests > 0) {
        status = SubmissionStatus.WRONG_ANSWER;
      } else {
        status = SubmissionStatus.RUNTIME_ERROR;
      }

      return {
        status,
        score,
        totalTests: testCases.length,
        passedTests,
        failedTests,
        testResults,
        executionTime,
        memoryUsed: maxMemoryUsed,
      };
    } catch (error: any) {
      return {
        status: SubmissionStatus.RUNTIME_ERROR,
        score: 0,
        totalTests: testCases.length,
        passedTests: 0,
        failedTests: testCases.length,
        testResults,
        executionTime: Date.now() - startTime,
        memoryUsed: 0,
        error: error.message,
      };
    }
  }

  /**
   * Run a single test case
   */
  private static async runTestCase(
    code: string,
    testCase: TestCase,
    constraints: Required<GradingConstraints>
  ): Promise<TestResult> {
    const testStartTime = Date.now();
    const simulator = new Simulator();
    const assembler = new Assembler();

    try {
      // Assemble the code
      const assembled = assembler.assemble(code);

      // Load program into memory
      simulator.loadProgram(assembled.bytecode, 0);

      // Get CPU state to set up initial conditions
      const cpuState = simulator.getCPUState();
      const bus = simulator.getMemoryBus();

      // Set up initial state from test case
      if (testCase.input.registers) {
        Object.entries(testCase.input.registers).forEach(([reg, value]) => {
          if (reg === 'A') cpuState.registers.A = value;
          else if (reg === 'B') cpuState.registers.B = value;
          else if (reg === 'C') cpuState.registers.C = value;
          else if (reg === 'D') cpuState.registers.D = value;
          else if (reg === 'PC') cpuState.PC = value;
          else if (reg === 'SP') cpuState.SP = value;
        });
      }

      if (testCase.input.memory) {
        testCase.input.memory.forEach(({ address, value }) => {
          bus.write(address, value);
        });
      }

      if (testCase.input.stack) {
        testCase.input.stack.forEach((value, i) => {
          const sp = cpuState.SP;
          bus.write(sp - i, value);
        });
      }

      // Run with timeout and cycle limit
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error('Timeout')), constraints.timeoutMs);
      });

      const executionPromise = new Promise<void>((resolve, reject) => {
        try {
          let cycles = 0;
          while (!simulator.isHalted() && cycles < constraints.maxCycles) {
            simulator.step();
            cycles++;
          }
          
          if (cycles >= constraints.maxCycles) {
            reject(new Error('Cycle limit exceeded'));
          } else {
            resolve();
          }
        } catch (err) {
          reject(err);
        }
      });

      await Promise.race([executionPromise, timeoutPromise]);

      // Compare results
      const passed = this.compareResults(simulator, testCase.expected);
      const executionTime = Date.now() - testStartTime;
      const finalState = simulator.getCPUState();

      return {
        testCaseId: testCase.id,
        passed,
        actualOutput: this.extractOutput(simulator, testCase.expected),
        expectedOutput: testCase.expected,
        executionTime,
        cyclesUsed: finalState.cycles,
        memoryUsed: this.calculateMemoryUsage(simulator),
      };
    } catch (error: any) {
      const executionTime = Date.now() - testStartTime;
      const cpuState = simulator.getCPUState();
      
      // Determine error type
      const errorMsg = error.message;
      if (errorMsg.includes('Timeout')) {
        return {
          testCaseId: testCase.id,
          passed: false,
          executionTime: constraints.timeoutMs,
          cyclesUsed: cpuState.cycles,
          memoryUsed: this.calculateMemoryUsage(simulator),
          error: 'Time limit exceeded',
        };
      }

      return {
        testCaseId: testCase.id,
        passed: false,
        executionTime,
        cyclesUsed: cpuState.cycles,
        memoryUsed: this.calculateMemoryUsage(simulator),
        error: errorMsg,
      };
    }
  }

  /**
   * Compare simulator output with expected results
   */
  private static compareResults(simulator: Simulator, expected: TestCase['expected']): boolean {
    const cpuState = simulator.getCPUState();
    const bus = simulator.getMemoryBus();

    // Check registers
    if (expected.registers) {
      for (const [reg, expectedValue] of Object.entries(expected.registers)) {
        let actualValue: number;
        if (reg === 'A') actualValue = cpuState.registers.A;
        else if (reg === 'B') actualValue = cpuState.registers.B;
        else if (reg === 'C') actualValue = cpuState.registers.C;
        else if (reg === 'D') actualValue = cpuState.registers.D;
        else if (reg === 'PC') actualValue = cpuState.PC;
        else if (reg === 'SP') actualValue = cpuState.SP;
        else continue;
        
        if (actualValue !== expectedValue) {
          return false;
        }
      }
    }

    // Check memory
    if (expected.memory) {
      for (const { address, value } of expected.memory) {
        const actualValue = bus.read(address);
        if (actualValue !== value) {
          return false;
        }
      }
    }

    // Check flags
    if (expected.flags) {
      const FLAGS = cpuState.FLAGS;
      for (const [flag, expectedValue] of Object.entries(expected.flags)) {
        let actualValue: boolean;
        if (flag === 'Z') actualValue = (FLAGS & 0x01) !== 0;
        else if (flag === 'C') actualValue = (FLAGS & 0x02) !== 0;
        else if (flag === 'N') actualValue = (FLAGS & 0x04) !== 0;
        else if (flag === 'O') actualValue = (FLAGS & 0x08) !== 0;
        else if (flag === 'H') actualValue = (FLAGS & 0x10) !== 0;
        else continue;
        
        if (actualValue !== expectedValue) {
          return false;
        }
      }
    }

    // Check output (memory-mapped display or specific output region)
    if (expected.output) {
      const actualOutput = this.readOutput(simulator);
      if (actualOutput !== expected.output) {
        return false;
      }
    }

    return true;
  }

  /**
   * Extract output from simulator for comparison
   */
  private static extractOutput(simulator: Simulator, expected: TestCase['expected']): any {
    return {
      registers: expected.registers ? this.getRegisterValues(simulator) : undefined,
      memory: expected.memory ? this.getMemoryValues(simulator, expected.memory) : undefined,
      flags: expected.flags ? this.getFlagValues(simulator) : undefined,
      output: expected.output ? this.readOutput(simulator) : undefined,
    };
  }

  /**
   * Get all register values
   */
  private static getRegisterValues(simulator: Simulator): Record<string, number> {
    const cpuState = simulator.getCPUState();
    return {
      A: cpuState.registers.A,
      B: cpuState.registers.B,
      C: cpuState.registers.C,
      D: cpuState.registers.D,
      PC: cpuState.PC,
      SP: cpuState.SP,
    };
  }

  /**
   * Get specific memory values
   */
  private static getMemoryValues(
    simulator: Simulator,
    locations: Array<{ address: number; value: number }>
  ): Array<{ address: number; value: number }> {
    const bus = simulator.getMemoryBus();
    return locations.map(({ address }) => ({
      address,
      value: bus.read(address),
    }));
  }

  /**
   * Get all flag values
   */
  private static getFlagValues(simulator: Simulator): Record<string, boolean> {
    const cpuState = simulator.getCPUState();
    const FLAGS = cpuState.FLAGS;
    return {
      Z: (FLAGS & 0x01) !== 0,
      C: (FLAGS & 0x02) !== 0,
      N: (FLAGS & 0x04) !== 0,
      O: (FLAGS & 0x08) !== 0,
      H: (FLAGS & 0x10) !== 0,
    };
  }

  /**
   * Read output from memory-mapped display region
   */
  private static readOutput(simulator: Simulator): string {
    // Read from display memory region (0xFF00-0xFFFF)
    const bus = simulator.getMemoryBus();
    const displayStart = 0xFF00;
    const displaySize = 256;
    let output = '';

    for (let i = 0; i < displaySize; i++) {
      const byte = bus.read(displayStart + i);
      if (byte !== 0) {
        output += String.fromCharCode(byte);
      }
    }

    return output.trim();
  }

  /**
   * Calculate memory usage (non-zero bytes)
   */
  private static calculateMemoryUsage(simulator: Simulator): number {
    const bus = simulator.getMemoryBus();
    let usedBytes = 0;
    const memorySize = 65536;

    for (let i = 0; i < memorySize; i++) {
      if (bus.read(i) !== 0) {
        usedBytes++;
      }
    }

    return usedBytes;
  }

  /**
   * Calculate final score based on test results and performance
   */
  private static calculateScore(
    passedTests: number,
    totalTests: number,
    testResults: TestResult[]
  ): number {
    if (passedTests === 0) return 0;

    // Base score from correctness (0-80 points)
    const correctnessScore = (passedTests / totalTests) * 80;

    // Performance bonus (0-20 points)
    const avgCycles = testResults.reduce((sum, r) => sum + r.cyclesUsed, 0) / testResults.length;
    const performanceScore = Math.max(0, 20 - (avgCycles / 10000)); // Bonus for fewer cycles

    return Math.round(correctnessScore + performanceScore);
  }
}
