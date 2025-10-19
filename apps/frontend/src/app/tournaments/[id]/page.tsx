'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import TournamentBracket from '@/components/tournaments/TournamentBracket';

interface Tournament {
  id: string;
  name: string;
  description: string;
  startTime: string;
  endTime: string;
  status: 'UPCOMING' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
  maxParticipants: number;
  currentParticipants: number;
  prizePool?: number;
  rules?: string;
  bracket?: any;
  participants?: Participant[];
  challenges?: Challenge[];
}

interface Participant {
  id: string;
  userId: string;
  username: string;
  seed: number;
  score: number;
  rank?: number;
}

interface Challenge {
  id: string;
  challengeId: string;
  title: string;
  points: number;
  order: number;
}

interface LeaderboardEntry {
  userId: string;
  username: string;
  score: number;
  rank: number;
  completedChallenges: number;
}

export default function TournamentDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [registering, setRegistering] = useState(false);
  const [isRegistered, setIsRegistered] = useState(false);
  const [activeTab, setActiveTab] = useState<'info' | 'bracket' | 'leaderboard' | 'challenges'>('info');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchTournament();
    fetchLeaderboard();
  }, [params.id]);

  const fetchTournament = async () => {
    try {
      const res = await fetch(`/api/tournaments/${params.id}`);
      if (!res.ok) {
        throw new Error('Tournament not found');
      }
      const data = await res.json();
      setTournament(data);
      
      // Check if current user is registered (would need auth context in real app)
      // For now, just check if any participants exist
      setIsRegistered(data.participants && data.participants.length > 0);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchLeaderboard = async () => {
    try {
      const res = await fetch(`/api/tournaments/${params.id}/leaderboard`);
      if (res.ok) {
        const data = await res.json();
        setLeaderboard(data.leaderboard || data);
      }
    } catch (err) {
      console.error('Failed to fetch leaderboard:', err);
    }
  };

  const handleRegister = async () => {
    if (!tournament) return;
    
    setRegistering(true);
    setError(null);
    
    try {
      const res = await fetch(`/api/tournaments/${tournament.id}/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Registration failed');
      }
      
      setIsRegistered(true);
      await fetchTournament(); // Refresh tournament data
    } catch (err: any) {
      setError(err.message);
    } finally {
      setRegistering(false);
    }
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      'UPCOMING': 'text-blue-400 border-blue-400',
      'ACTIVE': 'text-green-400 border-green-400',
      'COMPLETED': 'text-gray-400 border-gray-400',
      'CANCELLED': 'text-red-400 border-red-400',
    };
    return colors[status] || 'text-gray-400 border-gray-400';
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-green-500 font-mono text-2xl animate-pulse">
          LOADING TOURNAMENT...
        </div>
      </div>
    );
  }

  if (error || !tournament) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-500 font-mono text-2xl mb-4">
            ERROR: {error || 'Tournament not found'}
          </div>
          <button
            onClick={() => router.push('/tournaments')}
            className="px-6 py-2 bg-green-600 hover:bg-green-700 text-white 
                     font-mono rounded transition-colors"
          >
            Back to Tournaments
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
            <div>
              <h1 className="text-3xl font-mono font-bold text-green-500 mb-2">
                {tournament.name}
              </h1>
              <span className={`inline-block px-3 py-1 text-sm font-mono border rounded
                ${getStatusColor(tournament.status)}`}>
                {tournament.status}
              </span>
            </div>
            
            <div className="text-right">
              {tournament.prizePool && tournament.prizePool > 0 && (
                <div className="text-2xl font-mono text-yellow-400 mb-2">
                  ${tournament.prizePool.toLocaleString()}
                </div>
              )}
              <div className="text-sm font-mono text-gray-400">
                {tournament.currentParticipants || 0} / {tournament.maxParticipants} participants
              </div>
            </div>
          </div>

          <p className="text-gray-300 font-mono mb-4">
            {tournament.description}
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm font-mono">
            <div>
              <span className="text-gray-400">Start: </span>
              <span className="text-green-400">{formatDate(tournament.startTime)}</span>
            </div>
            <div>
              <span className="text-gray-400">End: </span>
              <span className="text-green-400">{formatDate(tournament.endTime)}</span>
            </div>
          </div>

          {/* Registration Button */}
          {tournament.status === 'UPCOMING' && !isRegistered && (
            <button
              onClick={handleRegister}
              disabled={registering}
              className={`mt-6 px-8 py-3 font-mono rounded transition-all
                ${registering 
                  ? 'bg-gray-600 text-gray-400 cursor-not-allowed' 
                  : 'bg-green-600 hover:bg-green-700 text-white hover:shadow-lg hover:shadow-green-500/30'
                }`}
            >
              {registering ? 'REGISTERING...' : 'REGISTER FOR TOURNAMENT'}
            </button>
          )}

          {isRegistered && (
            <div className="mt-4 p-3 bg-green-900/30 border border-green-600 rounded">
              <span className="text-green-400 font-mono">
                ✓ You are registered for this tournament
              </span>
            </div>
          )}
        </div>

        {/* Tabs */}
        <div className="bg-gray-800 border border-green-500 rounded-lg overflow-hidden">
          <div className="flex border-b border-green-500">
            {(['info', 'bracket', 'leaderboard', 'challenges'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`flex-1 px-4 py-3 font-mono text-sm uppercase transition-all
                  ${activeTab === tab 
                    ? 'bg-green-600 text-white' 
                    : 'bg-gray-700 text-green-400 hover:bg-gray-600'
                  }`}
                disabled={tab === 'bracket' && tournament.status === 'UPCOMING'}
              >
                {tab}
                {tab === 'bracket' && tournament.status === 'UPCOMING' && (
                  <span className="ml-2 text-xs">(Not Started)</span>
                )}
              </button>
            ))}
          </div>

          <div className="p-6">
            {/* Info Tab */}
            {activeTab === 'info' && (
              <div className="space-y-6">
                {tournament.rules && (
                  <div>
                    <h3 className="text-xl font-mono font-bold text-green-500 mb-3">
                      Tournament Rules
                    </h3>
                    <div className="p-4 bg-gray-900 rounded border border-gray-700">
                      <pre className="text-gray-300 font-mono text-sm whitespace-pre-wrap">
                        {tournament.rules}
                      </pre>
                    </div>
                  </div>
                )}

                {tournament.participants && tournament.participants.length > 0 && (
                  <div>
                    <h3 className="text-xl font-mono font-bold text-green-500 mb-3">
                      Registered Participants ({tournament.participants.length})
                    </h3>
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                      {tournament.participants.map((participant) => (
                        <div
                          key={participant.id}
                          className="p-3 bg-gray-900 rounded border border-gray-700
                                   hover:border-green-500 transition-colors"
                        >
                          <div className="text-green-400 font-mono text-sm">
                            #{participant.seed} - {participant.username}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Bracket Tab */}
            {activeTab === 'bracket' && (
              <div>
                {tournament.bracket ? (
                  <TournamentBracket 
                    matches={tournament.bracket.matches || []} 
                    type={tournament.bracket.type || 'SINGLE_ELIMINATION'} 
                  />
                ) : (
                  <div className="text-center py-12">
                    <div className="text-gray-500 font-mono text-xl">
                      {tournament.status === 'UPCOMING' 
                        ? 'Tournament has not started yet' 
                        : 'No bracket data available'}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Leaderboard Tab */}
            {activeTab === 'leaderboard' && (
              <div>
                <h3 className="text-xl font-mono font-bold text-green-500 mb-4">
                  Current Standings
                </h3>
                {leaderboard.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full font-mono text-sm">
                      <thead>
                        <tr className="border-b border-gray-700">
                          <th className="text-left py-2 px-4 text-gray-400">Rank</th>
                          <th className="text-left py-2 px-4 text-gray-400">Player</th>
                          <th className="text-right py-2 px-4 text-gray-400">Score</th>
                          <th className="text-right py-2 px-4 text-gray-400">Challenges</th>
                        </tr>
                      </thead>
                      <tbody>
                        {leaderboard.map((entry, index) => (
                          <tr
                            key={entry.userId}
                            className="border-b border-gray-800 hover:bg-gray-800/50"
                          >
                            <td className="py-2 px-4">
                              <span className={`
                                ${index === 0 ? 'text-yellow-400' : 
                                  index === 1 ? 'text-gray-300' : 
                                  index === 2 ? 'text-orange-600' : 
                                  'text-gray-500'}
                              `}>
                                #{entry.rank || index + 1}
                              </span>
                            </td>
                            <td className="py-2 px-4 text-green-400">
                              {entry.username}
                            </td>
                            <td className="text-right py-2 px-4 text-white">
                              {entry.score}
                            </td>
                            <td className="text-right py-2 px-4 text-gray-400">
                              {entry.completedChallenges || 0}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <div className="text-gray-500 font-mono">
                      No scores yet
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Challenges Tab */}
            {activeTab === 'challenges' && (
              <div>
                <h3 className="text-xl font-mono font-bold text-green-500 mb-4">
                  Tournament Challenges
                </h3>
                {tournament.challenges && tournament.challenges.length > 0 ? (
                  <div className="space-y-3">
                    {tournament.challenges
                      .sort((a, b) => a.order - b.order)
                      .map((challenge) => (
                        <div
                          key={challenge.id}
                          className="p-4 bg-gray-900 rounded border border-gray-700
                                   hover:border-green-500 transition-colors cursor-pointer"
                          onClick={() => router.push(`/challenges/${challenge.challengeId}`)}
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <span className="text-gray-400 font-mono text-sm">
                                Challenge #{challenge.order}
                              </span>
                              <h4 className="text-green-400 font-mono font-bold">
                                {challenge.title}
                              </h4>
                            </div>
                            <div className="text-yellow-400 font-mono">
                              {challenge.points} pts
                            </div>
                          </div>
                        </div>
                      ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <div className="text-gray-500 font-mono">
                      No challenges assigned yet
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Error Display */}
        {error && (
          <div className="mt-6 bg-red-900/20 border border-red-600 rounded-lg p-4">
            <div className="text-red-400 font-mono">
              Error: {error}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}