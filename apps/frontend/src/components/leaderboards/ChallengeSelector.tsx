'use client';

import { useState, useEffect } from 'react';

interface Challenge {
  id: string;
  title: string;
  difficulty: string;
  category: string;
}

interface ChallengeLeaderboard {
  rank: number;
  userId: string;
  username: string;
  avatar: string | null;
  score: number;
  executionTime: number;
  submittedAt: string;
}

export default function ChallengeSelector() {
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [leaderboard, setLeaderboard] = useState<ChallengeLeaderboard[]>([]);
  const [loading, setLoading] = useState(false);
  const [challengesLoading, setChallengesLoading] = useState(true);

  useEffect(() => {
    fetchChallenges();
  }, []);

  useEffect(() => {
    if (selectedId) {
      fetchLeaderboard();
    }
  }, [selectedId]);

  const fetchChallenges = async () => {
    setChallengesLoading(true);
    try {
      const res = await fetch('/api/challenges?published=true');
      if (!res.ok) throw new Error('Failed to fetch challenges');
      const data = await res.json();
      setChallenges(data.challenges || []);
      if (data.challenges && data.challenges.length > 0) {
        setSelectedId(data.challenges[0].id);
      }
    } catch (error) {
      console.error('Error fetching challenges:', error);
    } finally {
      setChallengesLoading(false);
    }
  };

  const fetchLeaderboard = async () => {
    if (!selectedId) return;
    
    setLoading(true);
    try {
      const res = await fetch(`/api/leaderboards/challenges/${selectedId}`);
      if (!res.ok) throw new Error('Failed to fetch leaderboard');
      const data = await res.json();
      setLeaderboard(data.leaderboard || []);
    } catch (error) {
      console.error('Error fetching leaderboard:', error);
      setLeaderboard([]);
    } finally {
      setLoading(false);
    }
  };

  if (challengesLoading) {
    return (
      <div className="text-center text-gray-400 font-mono py-8">
        LOADING CHALLENGES...
      </div>
    );
  }

  if (challenges.length === 0) {
    return (
      <div className="text-center text-gray-400 font-mono py-8">
        No published challenges available
      </div>
    );
  }

  const selectedChallenge = challenges.find(c => c.id === selectedId);

  return (
    <div className="space-y-6">
      {/* Challenge Dropdown */}
      <div>
        <label className="block text-green-500 font-mono font-bold text-sm mb-2">
          SELECT CHALLENGE:
        </label>
        <select
          value={selectedId || ''}
          onChange={(e) => setSelectedId(e.target.value)}
          className="w-full px-4 py-2 bg-gray-900 border border-green-500 rounded font-mono text-sm text-gray-100 focus:outline-none focus:ring-2 focus:ring-green-500"
        >
          {challenges.map((challenge) => (
            <option key={challenge.id} value={challenge.id}>
              {challenge.title} ({challenge.difficulty})
            </option>
          ))}
        </select>
      </div>

      {/* Selected Challenge Info */}
      {selectedChallenge && (
        <div className="bg-gray-800 border border-green-500 rounded-lg p-4">
          <h3 className="text-green-500 font-mono font-bold text-lg">
            {selectedChallenge.title}
          </h3>
          <div className="flex gap-4 mt-2 text-sm">
            <span className={`font-mono font-bold ${getDifficultyColor(selectedChallenge.difficulty)}`}>
              {selectedChallenge.difficulty}
            </span>
            <span className="text-gray-400 font-mono">
              {selectedChallenge.category}
            </span>
          </div>
        </div>
      )}

      {/* Leaderboard Table */}
      {loading ? (
        <div className="text-center text-gray-400 font-mono py-8">
          LOADING LEADERBOARD...
        </div>
      ) : leaderboard.length === 0 ? (
        <div className="text-center text-gray-400 font-mono py-8">
          No submissions yet for this challenge
        </div>
      ) : (
        <div className="bg-gray-800 border border-green-500 rounded-lg overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-900 border-b border-green-500">
                <th className="px-4 py-3 text-left text-green-500 font-mono text-sm">RANK</th>
                <th className="px-4 py-3 text-left text-green-500 font-mono text-sm">PLAYER</th>
                <th className="px-4 py-3 text-left text-green-500 font-mono text-sm">SCORE</th>
                <th className="px-4 py-3 text-left text-green-500 font-mono text-sm">TIME</th>
                <th className="px-4 py-3 text-left text-green-500 font-mono text-sm">SUBMITTED</th>
              </tr>
            </thead>
            <tbody>
              {leaderboard.map((entry) => (
                <tr
                  key={entry.userId}
                  className="border-b border-gray-700 hover:bg-gray-700 transition-colors cursor-pointer"
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center space-x-2">
                      {entry.rank <= 3 && (
                        <span className="text-xl">
                          {entry.rank === 1 ? '🥇' : entry.rank === 2 ? '🥈' : '🥉'}
                        </span>
                      )}
                      <span className="text-gray-100 font-mono font-bold">#{entry.rank}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center space-x-2">
                      <div className="w-8 h-8 rounded-full bg-gray-700 border border-green-500 flex items-center justify-center overflow-hidden">
                        {entry.avatar ? (
                          <img src={entry.avatar} alt={entry.username} className="w-full h-full object-cover" />
                        ) : (
                          <span className="text-green-500 font-mono text-xs font-bold">
                            {entry.username[0]?.toUpperCase()}
                          </span>
                        )}
                      </div>
                      <span className="text-gray-100 font-mono">{entry.username}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-yellow-500 font-mono font-bold">{entry.score}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-gray-400 font-mono text-sm">{entry.executionTime}ms</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-gray-500 font-mono text-sm">
                      {new Date(entry.submittedAt).toLocaleDateString()}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function getDifficultyColor(difficulty: string): string {
  const colors: Record<string, string> = {
    BEGINNER: 'text-green-400',
    EASY: 'text-blue-400',
    MEDIUM: 'text-yellow-400',
    HARD: 'text-orange-400',
    EXPERT: 'text-red-400',
  };
  return colors[difficulty] || 'text-gray-400';
}
