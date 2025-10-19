'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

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
}

export default function TournamentsPage() {
  const router = useRouter();
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');

  useEffect(() => {
    fetchTournaments();
  }, []);

  const fetchTournaments = async () => {
    try {
      const res = await fetch('/api/tournaments');
      if (res.ok) {
        const data = await res.json();
        setTournaments(data.tournaments || data);
      }
    } catch (error) {
      console.error('Failed to fetch tournaments:', error);
    } finally {
      setLoading(false);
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

  const getStatusIcon = (status: string) => {
    const icons: Record<string, string> = {
      'UPCOMING': '⏱',
      'ACTIVE': '▶',
      'COMPLETED': '✓',
      'CANCELLED': '✗',
    };
    return icons[status] || '•';
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const filteredTournaments = tournaments.filter(tournament => {
    if (filter === 'all') return true;
    return tournament.status === filter;
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-green-500 font-mono text-2xl animate-pulse">
          LOADING TOURNAMENTS...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-mono font-bold text-green-500 mb-4 tracking-wider">
            TOURNAMENTS
          </h1>
          <p className="text-gray-400 font-mono">
            Compete in coding tournaments and prove your skills
          </p>
        </div>

        {/* Filter Tabs */}
        <div className="flex justify-center mb-8">
          <div className="bg-gray-800 border border-green-500 rounded-lg p-1 inline-flex">
            {['all', 'UPCOMING', 'ACTIVE', 'COMPLETED'].map((status) => (
              <button
                key={status}
                onClick={() => setFilter(status)}
                className={`px-4 py-2 font-mono text-sm rounded transition-all
                  ${filter === status 
                    ? 'bg-green-600 text-white' 
                    : 'text-green-400 hover:bg-gray-700'
                  }`}
              >
                {status === 'all' ? 'ALL' : status}
              </button>
            ))}
          </div>
        </div>

        {/* Tournament Grid */}
        {filteredTournaments.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-gray-500 font-mono text-xl">
              No tournaments found
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredTournaments.map((tournament) => (
              <div
                key={tournament.id}
                className="bg-gray-800 border border-green-500 rounded-lg p-6
                         hover:shadow-lg hover:shadow-green-500/30 transition-all
                         cursor-pointer group"
                onClick={() => router.push(`/tournaments/${tournament.id}`)}
              >
                {/* Tournament Header */}
                <div className="mb-4">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-xl font-mono font-bold text-green-400 
                                 group-hover:text-green-300 transition-colors">
                      {tournament.name}
                    </h3>
                    <span className={`text-2xl ${getStatusColor(tournament.status).split(' ')[0]}`}>
                      {getStatusIcon(tournament.status)}
                    </span>
                  </div>
                  <span className={`inline-block px-2 py-1 text-xs font-mono border rounded
                    ${getStatusColor(tournament.status)}`}>
                    {tournament.status}
                  </span>
                </div>

                {/* Description */}
                <p className="text-gray-300 font-mono text-sm mb-4 line-clamp-2">
                  {tournament.description}
                </p>

                {/* Tournament Info */}
                <div className="space-y-2 mb-4">
                  <div className="flex justify-between text-sm font-mono">
                    <span className="text-gray-400">Participants:</span>
                    <span className="text-green-400">
                      {tournament.currentParticipants || 0}/{tournament.maxParticipants}
                    </span>
                  </div>
                  
                  {tournament.prizePool && tournament.prizePool > 0 && (
                    <div className="flex justify-between text-sm font-mono">
                      <span className="text-gray-400">Prize Pool:</span>
                      <span className="text-yellow-400">
                        ${tournament.prizePool.toLocaleString()}
                      </span>
                    </div>
                  )}

                  <div className="flex justify-between text-sm font-mono">
                    <span className="text-gray-400">Start:</span>
                    <span className="text-gray-300 text-xs">
                      {formatDate(tournament.startTime)}
                    </span>
                  </div>
                </div>

                {/* Progress Bar */}
                {tournament.status === 'UPCOMING' && (
                  <div className="mt-4">
                    <div className="bg-gray-700 rounded-full h-2 overflow-hidden">
                      <div 
                        className="bg-green-500 h-full transition-all"
                        style={{ 
                          width: `${(tournament.currentParticipants || 0) / tournament.maxParticipants * 100}%` 
                        }}
                      />
                    </div>
                    <p className="text-xs text-gray-400 font-mono mt-1 text-center">
                      {tournament.maxParticipants - (tournament.currentParticipants || 0)} spots left
                    </p>
                  </div>
                )}

                {/* Action Button */}
                <button
                  className="w-full mt-4 px-4 py-2 font-mono text-sm rounded
                           bg-green-600 hover:bg-green-700 text-white
                           transition-colors"
                  onClick={(e) => {
                    e.stopPropagation();
                    router.push(`/tournaments/${tournament.id}`);
                  }}
                >
                  {tournament.status === 'UPCOMING' ? 'VIEW & REGISTER' : 
                   tournament.status === 'ACTIVE' ? 'VIEW BRACKET' : 
                   'VIEW RESULTS'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}