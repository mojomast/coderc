'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';

interface User {
  id: string;
  username: string;
  avatar: string | null;
  elo: number;
  _count: {
    followers: number;
  };
}

interface UserSearchProps {
  onSelect?: (user: User) => void;
  placeholder?: string;
}

export default function UserSearch({ onSelect, placeholder = 'Search users...' }: UserSearchProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (query.trim().length < 2) {
      setResults([]);
      setShowDropdown(false);
      return;
    }

    const debounceTimer = setTimeout(() => {
      searchUsers();
    }, 300);

    return () => clearTimeout(debounceTimer);
  }, [query]);

  const searchUsers = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/users/search?q=${encodeURIComponent(query)}`);
      if (!res.ok) throw new Error('Search failed');
      const data = await res.json();
      setResults(data.users || []);
      setShowDropdown(true);
    } catch (error) {
      console.error('Error searching users:', error);
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectUser = (user: User) => {
    setQuery('');
    setShowDropdown(false);
    onSelect?.(user);
  };

  return (
    <div ref={searchRef} className="relative w-full max-w-md">
      <div className="relative">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => query.length >= 2 && setShowDropdown(true)}
          placeholder={placeholder}
          className="w-full px-4 py-2 bg-gray-900 border border-green-500 rounded font-mono text-sm text-gray-100 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-green-500"
        />
        {loading && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2">
            <div className="w-4 h-4 border-2 border-green-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
        )}
      </div>

      {showDropdown && results.length > 0 && (
        <div className="absolute z-10 w-full mt-2 bg-gray-800 border border-green-500 rounded-lg shadow-lg max-h-80 overflow-y-auto">
          {results.map((user) => (
            <Link
              key={user.id}
              href={`/profile/${user.id}`}
              onClick={() => handleSelectUser(user)}
              className="block px-4 py-3 hover:bg-gray-700 transition-colors border-b border-gray-700 last:border-b-0"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-full bg-gray-700 border border-green-500 flex items-center justify-center overflow-hidden">
                    {user.avatar ? (
                      <img src={user.avatar} alt={user.username} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-green-500 font-mono font-bold">
                        {user.username[0]?.toUpperCase()}
                      </span>
                    )}
                  </div>
                  <div>
                    <div className="text-gray-100 font-mono font-bold">{user.username}</div>
                    <div className="text-gray-500 text-sm">
                      {user._count.followers} follower{user._count.followers !== 1 ? 's' : ''}
                    </div>
                  </div>
                </div>
                <div className="text-yellow-500 font-mono text-sm">
                  {user.elo} ELO
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {showDropdown && results.length === 0 && !loading && query.length >= 2 && (
        <div className="absolute z-10 w-full mt-2 bg-gray-800 border border-green-500 rounded-lg p-4">
          <div className="text-center text-gray-400 font-mono text-sm">
            No users found
          </div>
        </div>
      )}
    </div>
  );
}
