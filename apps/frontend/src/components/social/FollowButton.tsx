'use client';

import { useState } from 'react';

interface FollowButtonProps {
  userId: string;
  initialIsFollowing: boolean;
  onFollowChange?: (isFollowing: boolean) => void;
}

export default function FollowButton({ 
  userId, 
  initialIsFollowing, 
  onFollowChange 
}: FollowButtonProps) {
  const [isFollowing, setIsFollowing] = useState(initialIsFollowing);
  const [loading, setLoading] = useState(false);

  const handleToggleFollow = async () => {
    setLoading(true);
    try {
      const endpoint = `/api/users/${userId}/follow`;
      const method = isFollowing ? 'DELETE' : 'POST';
      
      const res = await fetch(endpoint, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!res.ok) {
        throw new Error('Failed to update follow status');
      }

      const newFollowingState = !isFollowing;
      setIsFollowing(newFollowingState);
      onFollowChange?.(newFollowingState);
    } catch (error) {
      console.error('Error toggling follow:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleToggleFollow}
      disabled={loading}
      className={`px-6 py-2 border font-mono text-sm font-bold rounded transition-colors ${
        isFollowing
          ? 'border-gray-500 bg-gray-800 text-gray-300 hover:bg-gray-700'
          : 'border-green-500 bg-green-500/10 text-green-500 hover:bg-green-500/20'
      } ${loading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
    >
      {loading ? 'LOADING...' : isFollowing ? 'FOLLOWING' : 'FOLLOW'}
    </button>
  );
}
