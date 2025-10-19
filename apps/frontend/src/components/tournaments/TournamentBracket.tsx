'use client';

import { useState } from 'react';

interface Match {
  id: string;
  round: number;
  matchNumber: number;
  bracket: 'winners' | 'losers' | 'finals';
  participant1?: { id: string; name: string };
  participant2?: { id: string; name: string };
  winner?: { id: string; name: string };
  status: 'pending' | 'in_progress' | 'completed';
}

interface BracketProps {
  matches: Match[];
  type: 'SINGLE_ELIMINATION' | 'DOUBLE_ELIMINATION';
}

export default function TournamentBracket({ matches, type }: BracketProps) {
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);

  // Group matches by bracket and round
  const groupedMatches = matches.reduce((acc, match) => {
    const key = `${match.bracket}-${match.round}`;
    if (!acc[key]) acc[key] = [];
    acc[key].push(match);
    return acc;
  }, {} as Record<string, Match[]>);

  const winnersRounds = Math.max(...matches.filter(m => m.bracket === 'winners').map(m => m.round));
  const losersRounds = matches.filter(m => m.bracket === 'losers').length > 0
    ? Math.max(...matches.filter(m => m.bracket === 'losers').map(m => m.round))
    : 0;

  const renderMatch = (match: Match, x: number, y: number) => {
    const isCompleted = match.status === 'completed';
    const isInProgress = match.status === 'in_progress';
    
    return (
      <g key={match.id} onClick={() => setSelectedMatch(match)} className="cursor-pointer">
        {/* Match box */}
        <rect
          x={x}
          y={y}
          width={180}
          height={80}
          fill="#1a1a1a"
          stroke={isCompleted ? '#22c55e' : isInProgress ? '#eab308' : '#10b981'}
          strokeWidth={2}
          rx={4}
          className="hover:fill-gray-800 transition-colors"
        />
        
        {/* Match number */}
        <text x={x + 90} y={y + 15} textAnchor="middle" fill="#10b981" fontSize={10} fontFamily="monospace">
          R{match.round} M{match.matchNumber}
        </text>
        
        {/* Participant 1 */}
        <rect
          x={x + 5}
          y={y + 20}
          width={170}
          height={25}
          fill={match.winner?.id === match.participant1?.id ? '#22c55e' : '#374151'}
          rx={2}
        />
        <text 
          x={x + 10} 
          y={y + 37} 
          fill="white" 
          fontSize={12} 
          fontFamily="monospace"
          className="select-none"
        >
          {match.participant1?.name || 'TBD'}
        </text>
        
        {/* Participant 2 */}
        <rect
          x={x + 5}
          y={y + 50}
          width={170}
          height={25}
          fill={match.winner?.id === match.participant2?.id ? '#22c55e' : '#374151'}
          rx={2}
        />
        <text 
          x={x + 10} 
          y={y + 67} 
          fill="white" 
          fontSize={12} 
          fontFamily="monospace"
          className="select-none"
        >
          {match.participant2?.name || 'TBD'}
        </text>
      </g>
    );
  };

  const renderWinnersBracket = () => {
    const elements: JSX.Element[] = [];
    const matchWidth = 200;
    const roundGap = 250;

    for (let round = 1; round <= winnersRounds; round++) {
      const roundMatches = groupedMatches[`winners-${round}`] || [];
      const x = (round - 1) * roundGap + 50;
      const verticalGap = 600 / (roundMatches.length + 1);

      roundMatches.forEach((match, idx) => {
        const y = verticalGap * (idx + 1);
        elements.push(renderMatch(match, x, y));

        // Draw connection lines to next round
        if (round < winnersRounds) {
          const nextX = x + matchWidth + 50;
          const nextY = y + 40;
          elements.push(
            <line
              key={`line-${match.id}`}
              x1={x + 180}
              y1={nextY}
              x2={nextX - 30}
              y2={nextY}
              stroke="#10b981"
              strokeWidth={2}
            />
          );
        }
      });
    }

    return elements;
  };

  const renderLosersBracket = () => {
    if (losersRounds === 0) return null;

    const elements: JSX.Element[] = [];
    const matchWidth = 200;
    const roundGap = 250;
    const yOffset = 700; // Position below winners bracket

    for (let round = 1; round <= losersRounds; round++) {
      const roundMatches = groupedMatches[`losers-${round}`] || [];
      const x = (round - 1) * roundGap + 50;
      const verticalGap = 300 / (roundMatches.length + 1);

      roundMatches.forEach((match, idx) => {
        const y = yOffset + verticalGap * (idx + 1);
        elements.push(renderMatch(match, x, y));

        // Draw connection lines
        if (round < losersRounds) {
          const nextX = x + matchWidth + 50;
          const nextY = y + 40;
          elements.push(
            <line
              key={`line-losers-${match.id}`}
              x1={x + 180}
              y1={nextY}
              x2={nextX - 30}
              y2={nextY}
              stroke="#10b981"
              strokeWidth={2}
              strokeDasharray="5,5"
            />
          );
        }
      });
    }

    // Add separator
    elements.unshift(
      <line
        key="separator"
        x1={0}
        y1={yOffset - 50}
        x2={winnersRounds * 250 + 200}
        y2={yOffset - 50}
        stroke="#10b981"
        strokeWidth={1}
        strokeDasharray="10,10"
      />
    );

    return elements;
  };

  const svgWidth = Math.max(winnersRounds, losersRounds) * 250 + 200;
  const svgHeight = type === 'DOUBLE_ELIMINATION' ? 1200 : 700;

  return (
    <div className="relative">
      <div className="overflow-x-auto bg-black border border-green-500 rounded-lg p-4">
        <svg width={svgWidth} height={svgHeight} className="min-w-full">
          <defs>
            <filter id="glow">
              <feGaussianBlur stdDeviation="2" result="coloredBlur"/>
              <feMerge>
                <feMergeNode in="coloredBlur"/>
                <feMergeNode in="SourceGraphic"/>
              </feMerge>
            </filter>
          </defs>

          {/* Winners Bracket */}
          <text x={20} y={30} fill="#10b981" fontSize={16} fontFamily="monospace" fontWeight="bold">
            WINNERS BRACKET
          </text>
          {renderWinnersBracket()}

          {/* Losers Bracket */}
          {type === 'DOUBLE_ELIMINATION' && losersRounds > 0 && (
            <>
              <text x={20} y={680} fill="#10b981" fontSize={16} fontFamily="monospace" fontWeight="bold">
                LOSERS BRACKET
              </text>
              {renderLosersBracket()}
            </>
          )}

          {/* Finals */}
          {matches.find(m => m.bracket === 'finals') && (
            <>
              <text 
                x={svgWidth - 200} 
                y={svgHeight - 150} 
                fill="#eab308" 
                fontSize={20} 
                fontFamily="monospace" 
                fontWeight="bold"
              >
                GRAND FINALS
              </text>
              {renderMatch(
                matches.find(m => m.bracket === 'finals')!,
                svgWidth - 230,
                svgHeight - 120
              )}
            </>
          )}
        </svg>
      </div>

      {/* Match details modal */}
      {selectedMatch && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50"
          onClick={() => setSelectedMatch(null)}
        >
          <div 
            className="bg-gray-900 border-2 border-green-500 rounded-lg p-6 max-w-md w-full font-mono"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-2xl font-bold text-green-400 mb-4">
              Round {selectedMatch.round} - Match {selectedMatch.matchNumber}
            </h3>
            
            <div className="space-y-4">
              <div className={`p-3 rounded ${selectedMatch.winner?.id === selectedMatch.participant1?.id ? 'bg-green-700' : 'bg-gray-800'}`}>
                <div className="text-white font-bold">{selectedMatch.participant1?.name || 'TBD'}</div>
                {selectedMatch.winner?.id === selectedMatch.participant1?.id && (
                  <div className="text-yellow-400 text-sm mt-1">WINNER</div>
                )}
              </div>

              <div className="text-center text-gray-500">VS</div>

              <div className={`p-3 rounded ${selectedMatch.winner?.id === selectedMatch.participant2?.id ? 'bg-green-700' : 'bg-gray-800'}`}>
                <div className="text-white font-bold">{selectedMatch.participant2?.name || 'TBD'}</div>
                {selectedMatch.winner?.id === selectedMatch.participant2?.id && (
                  <div className="text-yellow-400 text-sm mt-1">WINNER</div>
                )}
              </div>
            </div>

            <div className="mt-6 text-center">
              <span className={`px-3 py-1 rounded ${
                selectedMatch.status === 'completed' ? 'bg-green-600' :
                selectedMatch.status === 'in_progress' ? 'bg-yellow-600' :
                'bg-gray-600'
              } text-white text-sm`}>
                {selectedMatch.status.toUpperCase()}
              </span>
            </div>

            <button
              onClick={() => setSelectedMatch(null)}
              className="mt-6 w-full px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
