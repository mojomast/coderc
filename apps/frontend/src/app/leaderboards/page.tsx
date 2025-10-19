'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

interface LeaderboardEntry {
  rank: number;
  userId: string;
  username: string;
  avatar?: string | null;
  elo?: number;
  rankTier?: string;
  level?: number;
  totalXP?: number;
  challengesCompleted?: number;
  score?: number;
  executionTime?: number;
}

const rankColors: Record<string, string> = {
  Iron: 'text-gray-500',
  Bronze: 'text-orange-700',
  Silver: 'text-gray-400',
  Gold: 'text-yellow-500',
  Platinum: 'text-cyan-400',
  Diamond: 'text-blue-400',
  Master: 'text-purple-500',
  Grandmaster: 'text-red-500',
};

const rankIcons: Record<number, string> = {
  1: '🥇',
  2: '🥈',
  3: '🥉',
};

export default function LeaderboardsPage() {
  const [activeTab, setActiveTab] = useState<'global' | 'challenges' | 'tournaments'>('global');
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    fetchLeaderboard();
  }, [activeTab, page]);

  const fetchLeaderboard = async () => {
    setLoading(true);
    try {
      let url = '';
      if (activeTab === 'global') {
        url = `/api/leaderboards/global?page=${page}&limit=50`;
      }
      // For challenges and tournaments tabs, we'd show a list to select from
      // For now, just show global
      
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setLeaderboard(data.leaderboard || []);
        setTotalPages(data.pagination?.totalPages || 1);
      }
    } catch (error) {
      console.error('Error fetching leaderboard:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-900">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-mono font-bold text-green-500 mb-4 tracking-wider">
            LEADERBOARDS
          </h1>
          <p className="text-gray-400 font-mono">
            Top performers across all challenges and tournaments
          </p>
        </div>

        {/* Tab Navigation */}
        <div className="flex justify-center mb-8">
          <div className="bg-gray-800 border border-green-500 rounded-lg p-1 inline-flex">
            {(['global', 'challenges', 'tournaments'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => {
                  setActiveTab(tab);
                  setPage(1);
                }}
                className={`px-6 py-2 font-mono text-sm rounded transition-all capitalize
                  ${activeTab === tab 
                    ? 'bg-green-600 text-white' 
                    : 'text-green-400 hover:bg-gray-700'
                  }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {/* Content Area */}
        <div className="bg-gray-800 border border-green-500 rounded-lg p-6">
          {loading ? (
            <div className="text-center py-12 text-green-400 font-mono">
              Loading leaderboard...
            </div>
          ) : activeTab === 'global' ? (
            <>
              {/* Global Leaderboard Table */}
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-green-500 text-green-400 font-mono">
                      <th className="py-3 px-4 text-left">Rank</th>
                      <th className="py-3 px-4 text-left">Player</th>
                      <th className="py-3 px-4 text-center">Tier</th>
                      <th className="py-3 px-4 text-center">ELO</th>
                      <th className="py-3 px-4 text-center">Level</th>
                      <th className="py-3 px-4 text-center">Challenges</th>
                    </tr>
                  </thead>
                  <tbody>
                    {leaderboard.map((entry) => {
                      const rankIcon = rankIcons[entry.rank];
                      const tierColor = rankColors[entry.rankTier || ''] || 'text-gray-400';
                      
                      return (
                        <tr
                          key={entry.userId}
                          className="border-b border-gray-700 hover:bg-gray-700 transition-colors"
                        >
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2">
                              {rankIcon && <span className="text-2xl">{rankIcon}</span>}
                              <span className="text-green-400 font-mono font-bold">
                                #{entry.rank}
                              </span>
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <Link 
                              href={`/profile/${entry.userId}`}
                              className="flex items-center gap-3 hover:text-green-300"
                            >
                              <div className="w-10 h-10 bg-gray-700 border border-green-500 rounded flex items-center justify-center text-xl">
                                {entry.avatar ? (
                                  <img src={entry.avatar} alt={entry.username} className="w-full h-full rounded" />
                                ) : (
                                  <span>👤</span>
                                )}
                              </div>
                              <span className="text-white font-mono font-bold">
                                {entry.username}
                              </span>
                            </Link>
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span className={`font-mono font-bold ${tierColor}`}>
                              {entry.rankTier}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span className="text-white font-mono font-bold">
                              {entry.elo}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span className="text-gray-400 font-mono">
                              {entry.level}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span className="text-gray-400 font-mono">
                              {entry.challengesCompleted}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex justify-center gap-2 mt-6">
                  <button
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="px-4 py-2 bg-gray-700 border border-green-500 text-green-400 rounded font-mono disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-600"
                  >
                    Previous
                  </button>
                  
                  <span className="px-4 py-2 bg-gray-900 border border-green-500 text-green-400 rounded font-mono">
                    Page {page} of {totalPages}
                  </span>
                  
                  <button
                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                    className="px-4 py-2 bg-gray-700 border border-green-500 text-green-400 rounded font-mono disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-600"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-16">
              <div className="mb-6">
                <span className="text-6xl">🏆</span>
              </div>
              <h2 className="text-2xl font-mono text-green-500 mb-4">
                {activeTab === 'challenges' ? 'Challenge Leaderboards' : 'Tournament Standings'}
              </h2>
              <p className="text-gray-400 font-mono mb-8">
                Select a {activeTab === 'challenges' ? 'challenge' : 'tournament'} to view its leaderboard
              </p>
              
              <div className="flex gap-4 justify-center">
                <Link 
                  href={`/${activeTab}`}
                  className="px-6 py-2 bg-green-600 hover:bg-green-700 text-white font-mono rounded transition-colors"
                >
                  Browse {activeTab === 'challenges' ? 'Challenges' : 'Tournaments'}
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
