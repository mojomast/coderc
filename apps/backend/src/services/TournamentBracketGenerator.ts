/**
 * TournamentBracketGenerator - Tournament bracket generation and management
 * 
 * Features:
 * - Single elimination brackets
 * - Double elimination brackets
 * - Automatic seeding
 * - Bracket progression logic
 * - Bye handling for non-power-of-2 participant counts
 */

export type BracketType = 'SINGLE_ELIMINATION' | 'DOUBLE_ELIMINATION';

export interface Participant {
  id: string;
  name: string;
  seed: number;
  metadata?: any;
}

export interface Match {
  id: string;
  round: number;
  matchNumber: number;
  bracket: 'winners' | 'losers' | 'finals';
  participant1?: Participant;
  participant2?: Participant;
  winner?: Participant;
  loser?: Participant;
  status: 'pending' | 'in_progress' | 'completed';
  nextMatchId?: string; // Winner goes here
  loserNextMatchId?: string; // Loser goes here (double elim)
  startTime?: Date;
  endTime?: Date;
}

export interface Bracket {
  type: BracketType;
  matches: Match[];
  rounds: number;
  participants: Participant[];
}

export class TournamentBracketGenerator {
  /**
   * Generate a tournament bracket
   */
  static generateBracket(
    participants: Participant[],
    type: BracketType = 'SINGLE_ELIMINATION'
  ): Bracket {
    if (participants.length < 2) {
      throw new Error('At least 2 participants required');
    }

    // Sort by seed
    const sortedParticipants = [...participants].sort((a, b) => a.seed - b.seed);

    if (type === 'SINGLE_ELIMINATION') {
      return this.generateSingleElimination(sortedParticipants);
    } else {
      return this.generateDoubleElimination(sortedParticipants);
    }
  }

  /**
   * Generate single elimination bracket
   */
  private static generateSingleElimination(participants: Participant[]): Bracket {
    const numParticipants = participants.length;
    const rounds = Math.ceil(Math.log2(numParticipants));
    const totalSlots = Math.pow(2, rounds);
    const _byes = totalSlots - numParticipants;

    const matches: Match[] = [];
    let matchIdCounter = 1;

    // Calculate matches per round
    const matchesPerRound: number[] = [];
    for (let r = 0; r < rounds; r++) {
      matchesPerRound.push(Math.pow(2, rounds - 1 - r));
    }

    // Create all matches
    for (let round = 0; round < rounds; round++) {
      const matchesInRound = matchesPerRound[round];
      
      for (let matchNum = 0; matchNum < matchesInRound; matchNum++) {
        const matchId = `M${matchIdCounter}`;
        const match: Match = {
          id: matchId,
          round: round + 1,
          matchNumber: matchNum + 1,
          bracket: 'winners',
          status: 'pending',
        };

        // Link to next round
        if (round < rounds - 1) {
          const nextRoundMatchNum = Math.floor(matchNum / 2);
          const nextMatchId = this.calculateMatchId(round + 2, nextRoundMatchNum + 1, rounds);
          match.nextMatchId = `M${nextMatchId}`;
        }

        matches.push(match);
        matchIdCounter++;
      }
    }

    // Assign participants to first round
    const firstRoundMatches = matches.filter(m => m.round === 1);
    const participantPairs = this.seedParticipants(participants, totalSlots);

    participantPairs.forEach((pair, idx) => {
      if (idx < firstRoundMatches.length) {
        const match = firstRoundMatches[idx];
        match.participant1 = pair[0];
        match.participant2 = pair[1];

        // Auto-advance if bye
        if (!pair[1]) {
          match.status = 'completed';
          match.winner = pair[0];
          this.advanceWinner(matches, match);
        }
      }
    });

    return {
      type: 'SINGLE_ELIMINATION',
      matches,
      rounds,
      participants,
    };
  }

  /**
   * Generate double elimination bracket
   */
  private static generateDoubleElimination(participants: Participant[]): Bracket {
    const numParticipants = participants.length;
    const winnersRounds = Math.ceil(Math.log2(numParticipants));
    const losersRounds = (winnersRounds - 1) * 2;
    const totalRounds = winnersRounds + losersRounds + 1; // +1 for grand finals

    const matches: Match[] = [];
    let matchIdCounter = 1;

    // Generate winners bracket
    const winnersMatches = this.generateWinnersBracket(participants, winnersRounds);
    matches.push(...winnersMatches.map(m => ({ ...m, id: `M${matchIdCounter++}` })));

    // Generate losers bracket
    const losersMatches = this.generateLosersBracket(winnersRounds, losersRounds);
    matches.push(...losersMatches.map(m => ({ ...m, id: `M${matchIdCounter++}` })));

    // Add grand finals
    const grandFinals: Match = {
      id: `M${matchIdCounter}`,
      round: totalRounds,
      matchNumber: 1,
      bracket: 'finals',
      status: 'pending',
    };
    matches.push(grandFinals);

    return {
      type: 'DOUBLE_ELIMINATION',
      matches,
      rounds: totalRounds,
      participants,
    };
  }

  /**
   * Generate winners bracket for double elimination
   */
  private static generateWinnersBracket(participants: Participant[], rounds: number): Match[] {
    const matches: Match[] = [];
    const totalSlots = Math.pow(2, rounds);

    for (let round = 0; round < rounds; round++) {
      const matchesInRound = Math.pow(2, rounds - 1 - round);
      
      for (let matchNum = 0; matchNum < matchesInRound; matchNum++) {
        const match: Match = {
          id: `W${round + 1}-${matchNum + 1}`,
          round: round + 1,
          matchNumber: matchNum + 1,
          bracket: 'winners',
          status: 'pending',
        };

        // Link to next winners match
        if (round < rounds - 1) {
          match.nextMatchId = `W${round + 2}-${Math.floor(matchNum / 2) + 1}`;
        }

        // Link loser to losers bracket
        const loserRound = round * 2 + 1;
        match.loserNextMatchId = `L${loserRound}-${matchNum + 1}`;

        matches.push(match);
      }
    }

    // Assign participants to first round
    const firstRoundMatches = matches.filter(m => m.round === 1);
    const participantPairs = this.seedParticipants(participants, totalSlots);

    participantPairs.forEach((pair, idx) => {
      if (idx < firstRoundMatches.length) {
        firstRoundMatches[idx].participant1 = pair[0];
        firstRoundMatches[idx].participant2 = pair[1];
      }
    });

    return matches;
  }

  /**
   * Generate losers bracket for double elimination
   */
  private static generateLosersBracket(winnersRounds: number, losersRounds: number): Match[] {
    const matches: Match[] = [];

    for (let round = 0; round < losersRounds; round++) {
      const matchesInRound = Math.pow(2, winnersRounds - 2 - Math.floor(round / 2));
      
      for (let matchNum = 0; matchNum < matchesInRound; matchNum++) {
        const match: Match = {
          id: `L${round + 1}-${matchNum + 1}`,
          round: round + 1,
          matchNumber: matchNum + 1,
          bracket: 'losers',
          status: 'pending',
        };

        // Link to next losers match
        if (round < losersRounds - 1) {
          match.nextMatchId = `L${round + 2}-${Math.floor(matchNum / 2) + 1}`;
        }

        matches.push(match);
      }
    }

    return matches;
  }

  /**
   * Seed participants with proper bracket pairing
   * Returns pairs of [participant1, participant2 or undefined for bye]
   */
  private static seedParticipants(
    participants: Participant[],
    totalSlots: number
  ): Array<[Participant, Participant | undefined]> {
    const pairs: Array<[Participant, Participant | undefined]> = [];
    const _byes = totalSlots - participants.length;

    // Standard tournament seeding (1 vs n, 2 vs n-1, etc.)
    const seeding: number[] = [];
    for (let i = 0; i < totalSlots / 2; i++) {
      seeding.push(i);
      seeding.push(totalSlots - 1 - i);
    }

    for (let i = 0; i < totalSlots; i += 2) {
      const idx1 = seeding[i];
      const idx2 = seeding[i + 1];

      const p1 = idx1 < participants.length ? participants[idx1] : undefined;
      const p2 = idx2 < participants.length ? participants[idx2] : undefined;

      if (p1) {
        pairs.push([p1, p2]);
      }
    }

    return pairs;
  }

  /**
   * Advance winner to next match
   */
  private static advanceWinner(matches: Match[], completedMatch: Match): void {
    if (!completedMatch.winner || !completedMatch.nextMatchId) {
      return;
    }

    const nextMatch = matches.find(m => m.id === completedMatch.nextMatchId);
    if (!nextMatch) return;

    // Assign to first available slot
    if (!nextMatch.participant1) {
      nextMatch.participant1 = completedMatch.winner;
    } else if (!nextMatch.participant2) {
      nextMatch.participant2 = completedMatch.winner;
    }
  }

  /**
   * Calculate match ID for a given round and match number
   */
  private static calculateMatchId(round: number, matchNum: number, totalRounds: number): number {
    let id = 0;
    for (let r = 1; r < round; r++) {
      id += Math.pow(2, totalRounds - r);
    }
    return id + matchNum;
  }

  /**
   * Record match result and advance bracket
   */
  static recordMatchResult(
    bracket: Bracket,
    matchId: string,
    winnerId: string
  ): Bracket {
    const match = bracket.matches.find(m => m.id === matchId);
    if (!match) {
      throw new Error('Match not found');
    }

    if (match.status === 'completed') {
      throw new Error('Match already completed');
    }

    if (!match.participant1 || !match.participant2) {
      throw new Error('Match not ready (missing participants)');
    }

    // Determine winner and loser
    if (match.participant1.id === winnerId) {
      match.winner = match.participant1;
      match.loser = match.participant2;
    } else if (match.participant2.id === winnerId) {
      match.winner = match.participant2;
      match.loser = match.participant1;
    } else {
      throw new Error('Invalid winner ID');
    }

    match.status = 'completed';
    match.endTime = new Date();

    // Advance winner
    if (match.nextMatchId) {
      const nextMatch = bracket.matches.find(m => m.id === match.nextMatchId);
      if (nextMatch) {
        if (!nextMatch.participant1) {
          nextMatch.participant1 = match.winner;
        } else if (!nextMatch.participant2) {
          nextMatch.participant2 = match.winner;
        }
      }
    }

    // Advance loser (double elimination)
    if (bracket.type === 'DOUBLE_ELIMINATION' && match.loserNextMatchId) {
      const loserMatch = bracket.matches.find(m => m.id === match.loserNextMatchId);
      if (loserMatch) {
        if (!loserMatch.participant1) {
          loserMatch.participant1 = match.loser;
        } else if (!loserMatch.participant2) {
          loserMatch.participant2 = match.loser;
        }
      }
    }

    return bracket;
  }

  /**
   * Get current active matches (ready to play)
   */
  static getActiveMatches(bracket: Bracket): Match[] {
    return bracket.matches.filter(
      m => m.status === 'pending' && m.participant1 && m.participant2
    );
  }

  /**
   * Check if tournament is complete
   */
  static isTournamentComplete(bracket: Bracket): boolean {
    const finalMatch = bracket.matches.find(
      m => m.bracket === 'finals' || (m.bracket === 'winners' && !m.nextMatchId)
    );
    return finalMatch?.status === 'completed';
  }

  /**
   * Get tournament winner
   */
  static getTournamentWinner(bracket: Bracket): Participant | undefined {
    const finalMatch = bracket.matches.find(
      m => m.bracket === 'finals' || (m.bracket === 'winners' && !m.nextMatchId)
    );
    return finalMatch?.winner;
  }
}
