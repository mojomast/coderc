'use client'

import { useRouter } from 'next/navigation'

export default function Home() {
  const router = useRouter()
  
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gray-900 text-green-500">
      <div className="p-8 rounded-lg border-2 border-green-500 shadow-[0_0_30px_#00ff0044] bg-gray-800">
        <h1 className="text-4xl font-bold mb-4 font-mono text-center">
          CoderColossusussy
        </h1>
        <p className="text-lg mb-6 font-mono text-center">
          {'>'} SYSTEM READY_
        </p>
        <div className="space-y-2 font-mono text-sm mb-8">
          <p>{'>'} 8-bit CPU Simulator</p>
          <p>{'>'} Assembly Programming Challenges</p>
          <p>{'>'} Real-Time Collaboration</p>
          <p>{'>'} Competitive Tournaments</p>
        </div>
        
        <div className="space-y-4">
          {/* Main action buttons */}
          <div className="flex gap-4">
            <button 
              onClick={() => router.push('/simulator')}
              className="flex-1 px-6 py-3 bg-green-600 text-white font-mono font-bold 
                       hover:bg-green-700 transition-colors rounded"
            >
              LAUNCH SIMULATOR
            </button>
            <button 
              onClick={() => router.push('/challenges')}
              className="flex-1 px-6 py-3 border-2 border-green-500 text-green-500 
                       font-mono font-bold hover:bg-green-500 hover:text-gray-900 
                       transition-colors rounded"
            >
              VIEW CHALLENGES
            </button>
          </div>
          
          {/* Secondary navigation */}
          <div className="flex gap-4">
            <button 
              onClick={() => router.push('/tournaments')}
              className="flex-1 px-4 py-2 text-green-400 font-mono text-sm 
                       hover:text-green-300 transition-colors"
            >
              Tournaments →
            </button>
            <button 
              onClick={() => router.push('/leaderboards')}
              className="flex-1 px-4 py-2 text-green-400 font-mono text-sm 
                       hover:text-green-300 transition-colors"
            >
              Leaderboards →
            </button>
          </div>
          
          {/* Optional auth - moved to bottom and de-emphasized */}
          <div className="mt-6 pt-4 border-t border-gray-700">
            <p className="text-xs text-gray-500 font-mono text-center mb-2">
              Optional: Sign in for persistent progress
            </p>
            <div className="flex gap-2 justify-center">
              <button 
                className="px-4 py-1 text-xs border border-gray-600 text-gray-400 
                         font-mono hover:border-gray-500 hover:text-gray-300 
                         transition-colors rounded"
                onClick={() => alert('Guest mode active - progress saved locally')}
              >
                Continue as Guest
              </button>
              <button 
                className="px-4 py-1 text-xs border border-gray-600 text-gray-400 
                         font-mono hover:border-gray-500 hover:text-gray-300 
                         transition-colors rounded opacity-50 cursor-not-allowed"
                disabled
                title="Discord auth coming soon (optional feature)"
              >
                Discord Login
              </button>
            </div>
          </div>
        </div>
      </div>
      
      {/* CRT Scanline Effect */}
      <div className="fixed inset-0 pointer-events-none bg-gradient-to-b from-transparent via-[#00ff0011] to-transparent opacity-10" />
    </main>
  )
}
