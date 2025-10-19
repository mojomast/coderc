/**
 * ELO Ranking System & XP Calculator
 * 
 * Features:
 * - Standard ELO rating calculation for competitive matches
 * - XP system with leveling mechanics
 * - Leaderboard ranking algorithms
 * - Performance decay for inactive players
 */

export interface Player {
  id: string;
  elo: number;
  totalXP: number;
  level: number;
}

export interface MatchResult {
  player1Id: string;
  player2Id: string;
  winnerId: string;
  scoreDifference?: number;
}

export class ELORankingSystem {
  // ELO K-factor (rating change magnitude)
  private static readonly K_FACTOR = 32;
  
  // XP per level curve
  private static readonly XP_BASE = 100;
  private static readonly XP_MULTIPLIER = 1.5;
  
  /**
   * Calculate new ELO ratings after a match
   */
  static calculateELO(
    player1Elo: number,
    player2Elo: number,
    winnerId: '1' | '2'
  ): { player1NewElo: number; player2NewElo: number } {
    const expectedScore1 = this.getExpectedScore(player1Elo, player2Elo);
    const expectedScore2 = 1 - expectedScore1;
    
    const actualScore1 = winnerId === '1' ? 1 : 0;
    const actualScore2 = winnerId === '2' ? 1 : 0;
    
    const player1NewElo = Math.round(player1Elo + this.K_FACTOR * (actualScore1 - expectedScore1));
    const player2NewElo = Math.round(player2Elo + this.K_FACTOR * (actualScore2 - expectedScore2));
    
    return {
      player1NewElo: Math.max(0, player1NewElo),
      player2NewElo: Math.max(0, player2NewElo),
    };
  }
  
  /**
   * Calculate expected score (probability of winning)
   */
  private static getExpectedScore(playerElo: number, opponentElo: number): number {
    return 1 / (1 + Math.pow(10, (opponentElo - playerElo) / 400));
  }
  
  /**
   * Award XP for challenge completion
   */
  static calculateChallengeXP(
    difficulty: 'BEGINNER' | 'EASY' | 'MEDIUM' | 'HARD' | 'EXPERT',
    score: number,
    executionTime: number,
    optimalTime: number = 5000
  ): number {
    // Base XP by difficulty
    const baseXP = {
      BEGINNER: 50,
      EASY: 100,
      MEDIUM: 200,
      HARD: 400,
      EXPERT: 800,
    }[difficulty];
    
    // Score multiplier (0-100 score)
    const scoreMultiplier = score / 100;
    
    // Time bonus (faster = more XP, up to 50% bonus)
    const timeRatio = Math.min(1, optimalTime / executionTime);
    const timeBonus = 1 + (timeRatio * 0.5);
    
    return Math.round(baseXP * scoreMultiplier * timeBonus);
  }
  
  /**
   * Calculate XP required for next level
   */
  static getXPForLevel(level: number): number {
    return Math.round(this.XP_BASE * Math.pow(this.XP_MULTIPLIER, level - 1));
  }
  
  /**
   * Calculate total XP required to reach a level
   */
  static getTotalXPForLevel(level: number): number {
    let total = 0;
    for (let l = 1; l < level; l++) {
      total += this.getXPForLevel(l);
    }
    return total;
  }
  
  /**
   * Calculate current level from total XP
   */
  static getLevelFromXP(totalXP: number): { level: number; currentLevelXP: number; nextLevelXP: number } {
    let level = 1;
    let xpForLevel = this.getXPForLevel(level);
    let cumulativeXP = 0;
    
    while (totalXP >= cumulativeXP + xpForLevel) {
      cumulativeXP += xpForLevel;
      level++;
      xpForLevel = this.getXPForLevel(level);
    }
    
    return {
      level,
      currentLevelXP: totalXP - cumulativeXP,
      nextLevelXP: xpForLevel,
    };
  }
  
  /**
   * Award XP and update level
   */
  static awardXP(
    currentXP: number,
    currentLevel: number,
    xpToAward: number
  ): { newXP: number; newLevel: number; leveledUp: boolean; levelsGained: number } {
    const newXP = currentXP + xpToAward;
    const { level: newLevel } = this.getLevelFromXP(newXP);
    
    return {
      newXP,
      newLevel,
      leveledUp: newLevel > currentLevel,
      levelsGained: newLevel - currentLevel,
    };
  }
  
  /**
   * Apply rating decay for inactive players
   * Reduces ELO slightly for players who haven't competed recently
   */
  static applyDecay(
    currentElo: number,
    daysSinceLastMatch: number,
    decayThreshold: number = 30,
    decayRate: number = 0.01
  ): number {
    if (daysSinceLastMatch < decayThreshold) {
      return currentElo;
    }
    
    const daysOverThreshold = daysSinceLastMatch - decayThreshold;
    const decayMultiplier = Math.pow(1 - decayRate, daysOverThreshold);
    const decayedElo = Math.round(currentElo * decayMultiplier);
    
    // Never drop below 800 ELO
    return Math.max(800, decayedElo);
  }
  
  /**
   * Get player rank from ELO
   */
  static getRankFromELO(elo: number): string {
    if (elo >= 2400) return 'Grandmaster';
    if (elo >= 2200) return 'Master';
    if (elo >= 2000) return 'Diamond';
    if (elo >= 1800) return 'Platinum';
    if (elo >= 1600) return 'Gold';
    if (elo >= 1400) return 'Silver';
    if (elo >= 1200) return 'Bronze';
    return 'Iron';
  }
  
  /**
   * Calculate leaderboard rankings
   * Returns rank for each player based on ELO
   */
  static calculateRankings(
    players: Array<{ id: string; elo: number }>
  ): Map<string, number> {
    const sorted = [...players].sort((a, b) => b.elo - a.elo);
    const rankings = new Map<string, number>();
    
    let currentRank = 1;
    let previousElo = sorted[0]?.elo;
    
    sorted.forEach((player, index) => {
      // Same ELO = same rank
      if (player.elo < previousElo) {
        currentRank = index + 1;
      }
      
      rankings.set(player.id, currentRank);
      previousElo = player.elo;
    });
    
    return rankings;
  }
  
  /**
   * Generate leaderboard with pagination
   */
  static getLeaderboard(
    players: Array<{ id: string; name: string; elo: number; totalXP: number }>,
    page: number = 1,
    pageSize: number = 50
  ): {
    players: Array<{ id: string; name: string; elo: number; totalXP: number; rank: number }>;
    totalPages: number;
  } {
    const sorted = [...players].sort((a, b) => {
      // Primary: ELO descending
      if (b.elo !== a.elo) return b.elo - a.elo;
      // Tiebreaker: XP descending
      return b.totalXP - a.totalXP;
    });
    
    // Calculate ranks
    let currentRank = 1;
    let previousElo = sorted[0]?.elo;
    let previousXP = sorted[0]?.totalXP;
    
    const ranked = sorted.map((player, index) => {
      if (player.elo < previousElo || (player.elo === previousElo && player.totalXP < previousXP)) {
        currentRank = index + 1;
      }
      
      previousElo = player.elo;
      previousXP = player.totalXP;
      
      return {
        ...player,
        rank: currentRank,
      };
    });
    
    // Paginate
    const start = (page - 1) * pageSize;
    const end = start + pageSize;
    const paginatedPlayers = ranked.slice(start, end);
    
    return {
      players: paginatedPlayers,
      totalPages: Math.ceil(ranked.length / pageSize),
    };
  }
  
  /**
   * Calculate performance rating for a series of matches
   */
  static calculatePerformanceRating(
    playerElo: number,
    matches: Array<{ opponentElo: number; won: boolean }>
  ): number {
    if (matches.length === 0) return playerElo;
    
    const totalOpponentElo = matches.reduce((sum, m) => sum + m.opponentElo, 0);
    const avgOpponentElo = totalOpponentElo / matches.length;
    
    const winPercentage = matches.filter(m => m.won).length / matches.length;
    
    // Performance rating = avg opponent ELO + adjustment based on win rate
    const adjustment = this.getPerformanceAdjustment(winPercentage);
    
    return Math.round(avgOpponentElo + adjustment);
  }
  
  /**
   * Get ELO adjustment based on win percentage
   */
  private static getPerformanceAdjustment(winPercentage: number): number {
    // 50% win rate = 0 adjustment
    // 100% win rate = +400 adjustment
    // 0% win rate = -400 adjustment
    return (winPercentage - 0.5) * 800;
  }
  
  /**
   * Calculate tournament prize pool distribution
   */
  static calculatePrizeDistribution(
    totalPrize: number,
    numWinners: number = 3
  ): number[] {
    const distribution = [0.50, 0.30, 0.20]; // 1st, 2nd, 3rd place percentages
    
    return distribution.slice(0, numWinners).map(pct => Math.round(totalPrize * pct));
  }
}
