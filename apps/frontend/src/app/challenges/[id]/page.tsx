'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';

// Dynamically import Monaco to avoid SSR issues
const MonacoEditor = dynamic(
  () => import('@monaco-editor/react'),
  { 
    ssr: false,
    loading: () => (
      <div className="flex items-center justify-center h-96 bg-gray-800 rounded-lg">
        <span className="text-green-500 font-mono animate-pulse">Loading Editor...</span>
      </div>
    )
  }
);

interface TestCase {
  id: string;
  description?: string;
  input: {
    registers?: Record<string, number>;
    memory?: Array<{ address: number; value: number }>;
    stack?: number[];
  };
}

interface Challenge {
  id: string;
  title: string;
  description: string;
  difficulty: string;
  category: string;
  points: number;
  constraints?: string;
  examples?: string;
  testCases: TestCase[];
}

interface TestResult {
  testCaseId: string;
  passed: boolean;
  executionTime: number;
  cyclesUsed: number;
  error?: string;
}

interface SubmissionResult {
  id: string;
  status: 'ACCEPTED' | 'WRONG_ANSWER' | 'TIME_LIMIT' | 'MEMORY_LIMIT' | 'RUNTIME_ERROR' | 'COMPILE_ERROR';
  score: number;
  totalTests: number;
  passedTests: number;
  failedTests: number;
  testResults: TestResult[];
  executionTime: number;
  memoryUsed: number;
  cyclesUsed: number;
}

export default function ChallengeDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [code, setCode] = useState<string>(`; Write your assembly code here
; Available registers: A, B, C, D
; Stack pointer: SP
; Program counter: PC

START:
    ; Your code here
    HALT
`);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<SubmissionResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchChallenge();
  }, [params.id]);

  const fetchChallenge = async () => {
    try {
      const res = await fetch(`/api/challenges/${params.id}`);
      if (!res.ok) {
        throw new Error('Challenge not found');
      }
      const data = await res.json();
      setChallenge(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const submitSolution = async () => {
    if (!challenge) return;
    
    setSubmitting(true);
    setResult(null);
    setError(null);

    try {
      const res = await fetch(`/api/challenges/${challenge.id}/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ code }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Submission failed');
      }

      const submissionResult = await res.json();
      setResult(submissionResult);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const getDifficultyColor = (difficulty: string) => {
    const colors: Record<string, string> = {
      'BEGINNER': 'text-green-400 border-green-400',
      'EASY': 'text-blue-400 border-blue-400',
      'MEDIUM': 'text-yellow-400 border-yellow-400',
      'HARD': 'text-orange-400 border-orange-400',
      'EXPERT': 'text-red-400 border-red-400',
    };
    return colors[difficulty] || 'text-gray-400 border-gray-400';
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      'ACCEPTED': 'text-green-500',
      'WRONG_ANSWER': 'text-red-500',
      'TIME_LIMIT': 'text-yellow-500',
      'MEMORY_LIMIT': 'text-orange-500',
      'RUNTIME_ERROR': 'text-red-600',
      'COMPILE_ERROR': 'text-purple-500',
    };
    return colors[status] || 'text-gray-500';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-green-500 font-mono text-2xl animate-pulse">
          LOADING CHALLENGE...
        </div>
      </div>
    );
  }

  if (error || !challenge) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-500 font-mono text-2xl mb-4">
            ERROR: {error || 'Challenge not found'}
          </div>
          <button
            onClick={() => router.push('/challenges')}
            className="px-6 py-2 bg-green-600 hover:bg-green-700 text-white 
                     font-mono rounded transition-colors"
          >
            Back to Challenges
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900">
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        {/* Header */}
        <div className="bg-gray-800 border border-green-500 rounded-lg p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-3xl font-mono font-bold text-green-500">
              {challenge.title}
            </h1>
            <div className="flex items-center gap-4">
              <span className={`px-3 py-1 border rounded font-mono text-sm ${getDifficultyColor(challenge.difficulty)}`}>
                {challenge.difficulty}
              </span>
              <span className="text-green-400 font-mono">
                {challenge.points} pts
              </span>
            </div>
          </div>
          
          <div className="text-gray-300 font-mono whitespace-pre-wrap">
            {challenge.description}
          </div>

          {challenge.constraints && (
            <div className="mt-4 p-4 bg-gray-900 rounded border border-gray-700">
              <h3 className="text-green-400 font-mono font-bold mb-2">Constraints:</h3>
              <pre className="text-gray-400 font-mono text-sm">{challenge.constraints}</pre>
            </div>
          )}

          {challenge.examples && (
            <div className="mt-4 p-4 bg-gray-900 rounded border border-gray-700">
              <h3 className="text-green-400 font-mono font-bold mb-2">Examples:</h3>
              <pre className="text-gray-400 font-mono text-sm">{challenge.examples}</pre>
            </div>
          )}
        </div>

        {/* Test Cases */}
        <div className="bg-gray-800 border border-green-500 rounded-lg p-6 mb-6">
          <h2 className="text-xl font-mono font-bold text-green-500 mb-4">
            Test Cases
          </h2>
          <div className="space-y-3">
            {challenge.testCases.map((testCase, idx) => (
              <div key={testCase.id} className="p-4 bg-gray-900 rounded border border-gray-700">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-green-400 font-mono font-bold">
                    Test Case #{idx + 1}
                  </span>
                  {testCase.description && (
                    <span className="text-gray-400 font-mono text-sm">
                      {testCase.description}
                    </span>
                  )}
                </div>
                <div className="text-gray-300 font-mono text-sm">
                  <div>
                    <span className="text-green-300">Initial State:</span>
                  </div>
                  {testCase.input.registers && (
                    <div className="ml-4">
                      Registers: {JSON.stringify(testCase.input.registers)}
                    </div>
                  )}
                  {testCase.input.memory && testCase.input.memory.length > 0 && (
                    <div className="ml-4">
                      Memory: {testCase.input.memory.length} values initialized
                    </div>
                  )}
                  {testCase.input.stack && testCase.input.stack.length > 0 && (
                    <div className="ml-4">
                      Stack: {testCase.input.stack.length} values
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Code Editor */}
        <div className="bg-gray-800 border border-green-500 rounded-lg p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-mono font-bold text-green-500">
              Solution
            </h2>
            <button
              onClick={submitSolution}
              disabled={submitting}
              className={`px-6 py-2 font-mono rounded transition-all
                ${submitting 
                  ? 'bg-gray-600 text-gray-400 cursor-not-allowed' 
                  : 'bg-green-600 hover:bg-green-700 text-white hover:shadow-lg hover:shadow-green-500/30'
                }`}
            >
              {submitting ? 'SUBMITTING...' : 'SUBMIT SOLUTION'}
            </button>
          </div>
          
          <div className="border border-gray-700 rounded overflow-hidden">
            <MonacoEditor
              height="400px"
              defaultLanguage="plaintext"
              theme="vs-dark"
              value={code}
              onChange={(value) => setCode(value || '')}
              options={{
                fontSize: 14,
                fontFamily: 'monospace',
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                wordWrap: 'on',
                automaticLayout: true,
              }}
            />
          </div>
        </div>

        {/* Results */}
        {result && (
          <div className="bg-gray-800 border border-green-500 rounded-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-mono font-bold text-green-500">
                Results
              </h2>
              <span className={`text-xl font-mono font-bold ${getStatusColor(result.status)}`}>
                {result.status.replace('_', ' ')}
              </span>
            </div>

            {/* Summary */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <div className="bg-gray-900 p-4 rounded border border-gray-700">
                <div className="text-gray-400 font-mono text-sm">Score</div>
                <div className="text-2xl font-mono text-green-400">{result.score}%</div>
              </div>
              <div className="bg-gray-900 p-4 rounded border border-gray-700">
                <div className="text-gray-400 font-mono text-sm">Tests Passed</div>
                <div className="text-2xl font-mono text-green-400">
                  {result.passedTests}/{result.totalTests}
                </div>
              </div>
              <div className="bg-gray-900 p-4 rounded border border-gray-700">
                <div className="text-gray-400 font-mono text-sm">Execution Time</div>
                <div className="text-2xl font-mono text-green-400">{result.executionTime}ms</div>
              </div>
              <div className="bg-gray-900 p-4 rounded border border-gray-700">
                <div className="text-gray-400 font-mono text-sm">Cycles Used</div>
                <div className="text-2xl font-mono text-green-400">{result.cyclesUsed}</div>
              </div>
            </div>

            {/* Test Results */}
            <div className="space-y-2">
              <h3 className="text-green-400 font-mono font-bold mb-2">Test Results:</h3>
              {result.testResults.map((testResult, idx) => (
                <div 
                  key={testResult.testCaseId}
                  className={`p-3 rounded border font-mono text-sm
                    ${testResult.passed 
                      ? 'bg-green-900/20 border-green-600' 
                      : 'bg-red-900/20 border-red-600'
                    }`}
                >
                  <div className="flex items-center justify-between">
                    <span className={testResult.passed ? 'text-green-400' : 'text-red-400'}>
                      Test #{idx + 1}: {testResult.passed ? '✓ PASSED' : '✗ FAILED'}
                    </span>
                    <span className="text-gray-400">
                      {testResult.executionTime}ms | {testResult.cyclesUsed} cycles
                    </span>
                  </div>
                  {testResult.error && (
                    <div className="mt-2 text-red-300 text-xs">
                      Error: {testResult.error}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Error Display */}
        {error && (
          <div className="bg-red-900/20 border border-red-600 rounded-lg p-6">
            <div className="text-red-400 font-mono">
              Error: {error}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}