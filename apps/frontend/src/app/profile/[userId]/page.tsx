'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';

interface ProfileData {
  id: string;
  username: string;
  avatar: string | null;
  role: string;
  createdAt: string;
  stats: {
    elo: number;
    rank: string;
    totalXP: number;
    level: number;
    currentLevelXP: number;
    nextLevelXP: number;
    challengesCompleted: number;
    tournamentsPlayed: number;
    following: number;
    followers: number;
  };
  challengeStats: {
    total: number;
    accepted: number;
    pending: number;
    wrongAnswer: number;
  };
  recentSubmissions: Array<{
    id: string;
    challengeId: string;
    challengeTitle: string;
    status: string;
    score: number | null;
    submittedAt: string;
  }>;
  achievements: Array<{
    id: string;
    name: string;
    description: string;
    icon: string;
    category: string;
    points: number;
    unlockedAt: string;
  }>;
  tournaments: Array<{
    id: string;
    name: string;
    status: string;
    score: number;
    rank: number | null;
  }>;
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

export default function ProfilePage() {
  const params = useParams();
  const userId = params.userId as string;
  
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'challenges' | 'tournaments' | 'achievements'>('overview');

  useEffect(() => {
    fetchProfile();
  }, [userId]);

  const fetchProfile = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/profiles/${userId}`);
      if (res.ok) {
        const data = await res.json();
        setProfile(data);
      } else {
        console.error('Failed to fetch profile');
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-green-400 font-mono text-xl">Loading profile...</div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-4xl font-mono text-green-400 mb-4">Profile Not Found</h1>
          <p className="text-gray-400 font-mono mb-6">The requested user profile does not exist.</p>
          <Link href="/" className="px-6 py-2 bg-green-600 hover:bg-green-700 text-white font-mono rounded">
            Back to Home
          </Link>
        </div>
      </div>
    );
  }

  const xpProgress = (profile.stats.currentLevelXP / profile.stats.nextLevelXP) * 100;
  const rankColor = rankColors[profile.stats.rank] || 'text-gray-400';

  return (
    <div className="min-h-screen bg-gray-900">
      <div className="container mx-auto px-4 py-8">
        {/* Profile Header */}
        <div className="bg-gray-800 border border-green-500 rounded-lg p-6 mb-8">
          <div className="flex items-start gap-6">
            {/* Avatar */}
            <div className="w-24 h-24 bg-gray-700 border-2 border-green-500 rounded-lg flex items-center justify-center text-4xl">
              {profile.avatar ? (
                <img src={profile.avatar} alt={profile.username} className="w-full h-full rounded-lg" />
              ) : (
                <span>👤</span>
              )}
            </div>

            {/* User Info */}
            <div className="flex-1">
              <h1 className="text-3xl font-bold text-green-400 font-mono mb-2">{profile.username}</h1>
              
              <div className="flex items-center gap-4 mb-4">
                <span className={`text-xl font-bold font-mono ${rankColor}`}>
                  {profile.stats.rank}
                </span>
                <span className="text-gray-400 font-mono">ELO: {profile.stats.elo}</span>
                <span className="text-gray-400 font-mono">Level {profile.stats.level}</span>
              </div>

              {/* XP Progress Bar */}
              <div className="mb-4">
                <div className="flex justify-between text-sm text-gray-400 font-mono mb-1">
                  <span>XP: {profile.stats.currentLevelXP} / {profile.stats.nextLevelXP}</span>
                  <span>{Math.round(xpProgress)}%</span>
                </div>
                <div className="w-full bg-gray-700 rounded-full h-3 border border-green-500">
                  <div 
                    className="bg-green-500 h-full rounded-full transition-all duration-300"
                    style={{ width: `${xpProgress}%` }}
                  />
                </div>
              </div>

              {/* Quick Stats */}
              <div className="grid grid-cols-4 gap-4">
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-400 font-mono">{profile.stats.challengesCompleted}</div>
                  <div className="text-xs text-gray-400 font-mono">Challenges</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-400 font-mono">{profile.stats.tournamentsPlayed}</div>
                  <div className="text-xs text-gray-400 font-mono">Tournaments</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-400 font-mono">{profile.stats.followers}</div>
                  <div className="text-xs text-gray-400 font-mono">Followers</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-400 font-mono">{profile.stats.following}</div>
                  <div className="text-xs text-gray-400 font-mono">Following</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6">
          {(['overview', 'challenges', 'tournaments', 'achievements'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-6 py-2 font-mono rounded transition-all capitalize ${
                activeTab === tab
                  ? 'bg-green-600 text-white border border-green-500'
                  : 'bg-gray-800 text-green-400 border border-green-500 hover:bg-gray-700'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Submissions */}
          {activeTab === 'overview' && (
            <>
              <div className="bg-gray-800 border border-green-500 rounded-lg p-6">
                <h2 className="text-xl font-bold text-green-400 font-mono mb-4">Recent Submissions</h2>
                <div className="space-y-3">
                  {profile.recentSubmissions.map((submission) => (
                    <Link
                      key={submission.id}
                      href={`/challenges/${submission.challengeId}`}
                      className="block p-3 bg-gray-900 rounded hover:bg-gray-700 transition-colors border border-gray-700"
                    >
                      <div className="flex justify-between items-start mb-2">
                        <span className="text-green-400 font-mono font-bold">{submission.challengeTitle}</span>
                        <span className={`text-xs px-2 py-1 rounded ${
                          submission.status === 'ACCEPTED' ? 'bg-green-600' :
                          submission.status === 'WRONG_ANSWER' ? 'bg-red-600' :
                          'bg-yellow-600'
                        } text-white`}>
                          {submission.status}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm text-gray-400 font-mono">
                        <span>Score: {submission.score || 'N/A'}</span>
                        <span>{new Date(submission.submittedAt).toLocaleDateString()}</span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>

              {/* Challenge Stats */}
              <div className="bg-gray-800 border border-green-500 rounded-lg p-6">
                <h2 className="text-xl font-bold text-green-400 font-mono mb-4">Challenge Stats</h2>
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between mb-2">
                      <span className="text-gray-400 font-mono">Accepted</span>
                      <span className="text-green-400 font-mono font-bold">{profile.challengeStats.accepted}</span>
                    </div>
                    <div className="w-full bg-gray-700 rounded-full h-2">
                      <div 
                        className="bg-green-500 h-full rounded-full"
                        style={{ width: `${(profile.challengeStats.accepted / profile.challengeStats.total * 100) || 0}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between mb-2">
                      <span className="text-gray-400 font-mono">Wrong Answer</span>
                      <span className="text-red-400 font-mono font-bold">{profile.challengeStats.wrongAnswer}</span>
                    </div>
                    <div className="w-full bg-gray-700 rounded-full h-2">
                      <div 
                        className="bg-red-500 h-full rounded-full"
                        style={{ width: `${(profile.challengeStats.wrongAnswer / profile.challengeStats.total * 100) || 0}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {activeTab === 'achievements' && (
            <div className="lg:col-span-2">
              <div className="bg-gray-800 border border-green-500 rounded-lg p-6">
                <h2 className="text-xl font-bold text-green-400 font-mono mb-4">Achievements</h2>
                {profile.achievements.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {profile.achievements.map((achievement) => (
                      <div key={achievement.id} className="p-4 bg-gray-900 border border-green-500 rounded-lg">
                        <div className="text-3xl mb-2">{achievement.icon}</div>
                        <h3 className="text-green-400 font-mono font-bold mb-1">{achievement.name}</h3>
                        <p className="text-sm text-gray-400 mb-2">{achievement.description}</p>
                        <div className="flex justify-between text-xs">
                          <span className="text-yellow-400">{achievement.points} pts</span>
                          <span className="text-gray-500">{new Date(achievement.unlockedAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12 text-gray-400 font-mono">
                    No achievements unlocked yet
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'tournaments' && (
            <div className="lg:col-span-2">
              <div className="bg-gray-800 border border-green-500 rounded-lg p-6">
                <h2 className="text-xl font-bold text-green-400 font-mono mb-4">Tournament History</h2>
                {profile.tournaments.length > 0 ? (
                  <div className="space-y-3">
                    {profile.tournaments.map((tournament) => (
                      <Link
                        key={tournament.id}
                        href={`/tournaments/${tournament.id}`}
                        className="block p-4 bg-gray-900 rounded hover:bg-gray-700 transition-colors border border-gray-700"
                      >
                        <div className="flex justify-between items-center">
                          <div>
                            <h3 className="text-green-400 font-mono font-bold mb-1">{tournament.name}</h3>
                            <span className="text-sm text-gray-400">Status: {tournament.status}</span>
                          </div>
                          <div className="text-right">
                            <div className="text-2xl font-bold text-green-400 font-mono">#{tournament.rank || 'N/A'}</div>
                            <div className="text-sm text-gray-400">{tournament.score} pts</div>
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12 text-gray-400 font-mono">
                    No tournament history
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
