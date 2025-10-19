'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

interface Activity {
  id: string;
  type: 'submission' | 'achievement' | 'tournament';
  timestamp: string;
  data: any;
}

interface ActivityFeedProps {
  userId: string;
  limit?: number;
}

export default function ActivityFeed({ userId, limit = 20 }: ActivityFeedProps) {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchActivities();
  }, [userId]);

  const fetchActivities = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/profiles/${userId}/activity?limit=${limit}`);
      if (!res.ok) throw new Error('Failed to fetch activities');
      const data = await res.json();
      setActivities(data.activities || []);
    } catch (error) {
      console.error('Error fetching activities:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-gray-800 border border-green-500 rounded-lg p-6">
        <div className="text-center text-gray-400 font-mono">LOADING...</div>
      </div>
    );
  }

  if (activities.length === 0) {
    return (
      <div className="bg-gray-800 border border-green-500 rounded-lg p-6">
        <div className="text-center text-gray-400 font-mono">No recent activity</div>
      </div>
    );
  }

  return (
    <div className="bg-gray-800 border border-green-500 rounded-lg p-6 space-y-4">
      <h3 className="text-green-500 font-mono font-bold text-lg mb-4">RECENT ACTIVITY</h3>
      
      <div className="space-y-3">
        {activities.map((activity) => (
          <ActivityItem key={activity.id} activity={activity} />
        ))}
      </div>
    </div>
  );
}

function ActivityItem({ activity }: { activity: Activity }) {
  const getActivityContent = () => {
    switch (activity.type) {
      case 'submission':
        return (
          <div className="flex items-center justify-between">
            <div>
              <Link 
                href={`/challenges/${activity.data.challengeId}`}
                className="text-green-500 hover:text-green-400 font-bold"
              >
                {activity.data.challengeTitle}
              </Link>
              <span className="text-gray-400 ml-2">
                • {activity.data.status}
              </span>
              {activity.data.score && (
                <span className="text-yellow-500 ml-2">
                  {activity.data.score} pts
                </span>
              )}
            </div>
            <span className="text-gray-500 text-sm">
              {formatTimestamp(activity.timestamp)}
            </span>
          </div>
        );

      case 'achievement':
        return (
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <span className="text-2xl">{activity.data.icon}</span>
              <div>
                <div className="text-purple-400 font-bold">
                  Achievement Unlocked: {activity.data.name}
                </div>
                <div className="text-gray-500 text-sm">
                  +{activity.data.points} pts
                </div>
              </div>
            </div>
            <span className="text-gray-500 text-sm">
              {formatTimestamp(activity.timestamp)}
            </span>
          </div>
        );

      case 'tournament':
        return (
          <div className="flex items-center justify-between">
            <div>
              <Link 
                href={`/tournaments/${activity.data.tournamentId}`}
                className="text-blue-400 hover:text-blue-300 font-bold"
              >
                {activity.data.tournamentName}
              </Link>
              <span className="text-gray-400 ml-2">
                • Rank #{activity.data.rank}
              </span>
            </div>
            <span className="text-gray-500 text-sm">
              {formatTimestamp(activity.timestamp)}
            </span>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="bg-gray-900 border border-gray-700 rounded p-3 hover:border-green-500/50 transition-colors">
      {getActivityContent()}
    </div>
  );
}

function formatTimestamp(timestamp: string): string {
  const date = new Date(timestamp);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return 'just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString();
}
