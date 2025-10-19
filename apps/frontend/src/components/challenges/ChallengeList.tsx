'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

interface Challenge {
  id: string;
  title: string;
  description: string;
  difficulty: 'BEGINNER' | 'EASY' | 'MEDIUM' | 'HARD' | 'EXPERT';
  category: string;
  points: number;
  featured: boolean;
  _count: {
    submissions: number;
  };
}

const difficultyColors = {
  BEGINNER: 'bg-green-500',
  EASY: 'bg-blue-500',
  MEDIUM: 'bg-yellow-500',
  HARD: 'bg-orange-500',
  EXPERT: 'bg-red-500',
};

export default function ChallengeList() {
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({
    difficulty: '',
    category: '',
    featured: false,
  });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const fetchChallenges = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '20',
        ...(filter.difficulty && { difficulty: filter.difficulty }),
        ...(filter.category && { category: filter.category }),
        ...(filter.featured && { featured: 'true' }),
      });

      const res = await fetch(`/api/challenges?${params}`);
      const data = await res.json();
      
      setChallenges(data.challenges);
      setTotalPages(data.pagination.pages);
    } catch (error) {
      console.error('Error fetching challenges:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchChallenges();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter, page]);

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-4xl font-bold text-green-400">Challenges</h1>
        <Link 
          href="/challenges/new"
          className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded font-mono"
        >
          Create Challenge
        </Link>
      </div>

      {/* Filters */}
      <div className="mb-6 flex gap-4 flex-wrap">
        <select
          value={filter.difficulty}
          onChange={(e) => setFilter({ ...filter, difficulty: e.target.value })}
          className="px-4 py-2 bg-gray-800 border border-green-500 text-green-400 rounded font-mono"
        >
          <option value="">All Difficulties</option>
          <option value="BEGINNER">Beginner</option>
          <option value="EASY">Easy</option>
          <option value="MEDIUM">Medium</option>
          <option value="HARD">Hard</option>
          <option value="EXPERT">Expert</option>
        </select>

        <input
          type="text"
          placeholder="Filter by category..."
          value={filter.category}
          onChange={(e) => setFilter({ ...filter, category: e.target.value })}
          className="px-4 py-2 bg-gray-800 border border-green-500 text-green-400 rounded font-mono"
        />

        <label className="flex items-center gap-2 px-4 py-2 bg-gray-800 border border-green-500 text-green-400 rounded font-mono cursor-pointer">
          <input
            type="checkbox"
            checked={filter.featured}
            onChange={(e) => setFilter({ ...filter, featured: e.target.checked })}
            className="w-4 h-4"
          />
          Featured Only
        </label>
      </div>

      {/* Challenge Grid */}
      {loading ? (
        <div className="text-center py-12 text-green-400 font-mono">
          Loading challenges...
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
            {challenges.map((challenge) => (
              <Link 
                key={challenge.id}
                href={`/challenges/${challenge.id}`}
                className="block"
              >
                <div className="bg-gray-900 border border-green-500 rounded-lg p-6 hover:border-green-400 hover:shadow-lg hover:shadow-green-500/50 transition-all cursor-pointer">
                  {challenge.featured && (
                    <span className="inline-block px-2 py-1 bg-yellow-500 text-black text-xs font-bold rounded mb-2">
                      FEATURED
                    </span>
                  )}
                  
                  <h3 className="text-xl font-bold text-green-400 mb-2 font-mono">
                    {challenge.title}
                  </h3>
                  
                  <p className="text-gray-400 text-sm mb-4 line-clamp-2">
                    {challenge.description}
                  </p>
                  
                  <div className="flex items-center justify-between">
                    <span className={`px-2 py-1 ${difficultyColors[challenge.difficulty]} text-white text-xs font-bold rounded`}>
                      {challenge.difficulty}
                    </span>
                    
                    <div className="flex items-center gap-4 text-sm text-gray-400 font-mono">
                      <span>{challenge.points} pts</span>
                      <span>{challenge._count.submissions} submissions</span>
                    </div>
                  </div>
                  
                  <div className="mt-3 text-xs text-gray-500 font-mono">
                    {challenge.category}
                  </div>
                </div>
              </Link>
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex justify-center gap-2">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-4 py-2 bg-gray-800 border border-green-500 text-green-400 rounded font-mono disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-700"
              >
                Previous
              </button>
              
              <span className="px-4 py-2 bg-gray-900 border border-green-500 text-green-400 rounded font-mono">
                Page {page} of {totalPages}
              </span>
              
              <button
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="px-4 py-2 bg-gray-800 border border-green-500 text-green-400 rounded font-mono disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-700"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
