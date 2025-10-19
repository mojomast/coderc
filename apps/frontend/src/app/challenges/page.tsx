'use client';

import { Suspense } from 'react';
import ChallengeList from '@/components/challenges/ChallengeList';

export default function ChallengesPage() {
  return (
    <div className="min-h-screen bg-gray-900">
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-4xl font-mono font-bold text-green-500 mb-8 
                     text-center tracking-wider">
          CODING CHALLENGES
        </h1>
        
        <Suspense 
          fallback={
            <div className="flex items-center justify-center min-h-[400px]">
              <div className="text-green-500 font-mono text-xl animate-pulse">
                LOADING CHALLENGES...
              </div>
            </div>
          }
        >
          <ChallengeList />
        </Suspense>
      </div>
    </div>
  );
}