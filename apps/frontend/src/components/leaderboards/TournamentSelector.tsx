'use client';

import { useState, useEffect } from 'react';

interface Tournament {
  id: string;
  name: string;
  status: string;
  startTime: string;
  endTime: string;
}

interface TournamentLeaderboard {
  rank: number;
  userId: string;
  username: string;
  avatar: string | null;
  score: number;
  updatedAt: string;
}

export default function TournamentSelector() {
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [leaderboard, setLeaderboard] = useState<TournamentLeaderboard[]>([]);
  const [loading, setLoading] = useState(false);
  const [tournamentsLoading, setTournamentsLoading] = useState(true);

  useEffect(() => {
    fetchTournaments();
  }, []);

  useEffect(() => {
    if (selectedId) {
      fetchLeaderboard();
    }
  }, [selectedId]);

  const fetchTournaments = async () => {
    setTournamentsLoading(true);
    try {
      const res = await fetch('/api/tournaments');
      if (!res.ok) throw new Error('Failed to fetch tournaments');
      const data = await res.json();
      setTournaments(data.tournaments || []);
      if (data.tournaments && data.tournaments.length > 0) {
        setSelectedId(data.tournaments[0].id);
      }
    } catch (error) {
      console.error('Error fetching tournaments:', error);
    } finally {
      setTournamentsLoading(false);
    }
  };

  const fetchLeaderboard = async () => {
    if (!selectedId) return;
    
    setLoading(true);
    try {
      const res = await fetch(`/api/leaderboards/tournaments/${selectedId}`);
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

  if (tournamentsLoading) {
    return (
      <div className="text-center text-gray-400 font-mono py-8">
        LOADING TOURNAMENTS...
      </div>
    );
  }

  if (tournaments.length === 0) {
    return (
      <div className="text-center text-gray-400 font-mono py-8">
        No tournaments available
      </div>
    );
  }

  const selectedTournament = tournaments.find(t => t.id === selectedId);

  return (
    <div className="space-y-6">
      {/* Tournament Dropdown */}
      <div>
        <label className="block text-green-500 font-mono font-bold text-sm mb-2">
          SELECT TOURNAMENT:
        </label>
        <select
          value={selectedId || ''}
          onChange={(e) => setSelectedId(e.target.value)}
          className="w-full px-4 py-2 bg-gray-900 border border-green-500 rounded font-mono text-sm text-gray-100 focus:outline-none focus:ring-2 focus:ring-green-500"
        >
          {tournaments.map((tournament) => (
            <option key={tournament.id} value={tournament.id}>
              {tournament.name} ({tournament.status})
            </option>
          ))}
        </select>
      </div>

      {/* Selected Tournament Info */}
      {selectedTournament && (
        <div className="bg-gray-800 border border-green-500 rounded-lg p-4">
          <h3 className="text-green-500 font-mono font-bold text-lg">
            {selectedTournament.name}
          </h3>
          <div className="flex gap-4 mt-2 text-sm">
            <span className={`font-mono font-bold ${getStatusColor(selectedTournament.status)}`}>
              {selectedTournament.status}
            </span>
            <span className="text-gray-400 font-mono">
              {new Date(selectedTournament.startTime).toLocaleDateString()} - {new Date(selectedTournament.endTime).toLocaleDateString()}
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
          No participants yet for this tournament
        </div>
      ) : (
        <div className="bg-gray-800 border border-green-500 rounded-lg overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-900 border-b border-green-500">
                <th className="px-4 py-3 text-left text-green-500 font-mono text-sm">RANK</th>
                <th className="px-4 py-3 text-left text-green-500 font-mono text-sm">PLAYER</th>
                <th className="px-4 py-3 text-left text-green-500 font-mono text-sm">SCORE</th>
                <th className="px-4 py-3 text-left text-green-500 font-mono text-sm">LAST UPDATED</th>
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
                    <span className="text-gray-500 font-mono text-sm">
                      {new Date(entry.updatedAt).toLocaleDateString()}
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

function getStatusColor(status: string): string {
  const colors: Record<string, string> = {
    UPCOMING: 'text-blue-400',
    ACTIVE: 'text-green-400',
    COMPLETED: 'text-gray-400',
    CANCELLED: 'text-red-400',
  };
  return colors[status] || 'text-gray-400';
}
