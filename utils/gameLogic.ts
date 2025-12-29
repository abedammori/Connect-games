import { GameState, GameType, Player } from "../types";
import { setupDotsAndBoxes } from "../logic/dotsAndBoxes";
import { setupConnect4 } from "../logic/connect4";
import { setupWordClash } from "../logic/wordClash";
import { setupArabicWords } from "../logic/arabicWords";
import { setupAtomicReaction } from "../logic/atomicReaction";
import { setupChess } from "../logic/chess";
import { setupCheckers } from "../logic/checkers";

export const createInitialState = (type: GameType, players: Player[] = ['P1', 'P2']): GameState => {
  const playerNames: Record<Player, string> = {};
  const scores: Record<Player, number> = {};
  players.forEach((p, i) => {
    playerNames[p] = `Player ${i + 1}`;
    scores[p] = 0;
  });

  const common = {
    type,
    players,
    currentPlayer: players[0],
    scores,
    playerNames,
    isFinished: false,
    lastMove: null
  };
  
  switch (type) {
    case 'DOTS_AND_BOXES':
      return { ...common, ...setupDotsAndBoxes() };
    case 'CONNECT4':
      const c4Players = players.slice(0, 2);
      return { ...common, players: c4Players, ...setupConnect4() };
    case 'CHESS':
      return { ...common, ...setupChess(players) };
    case 'CHECKERS':
      return { ...common, ...setupCheckers(players) };
    case 'ARABIC_WORDS':
      return { ...common, ...setupArabicWords(players), rows: 0, cols: 0 };
    case 'ATOMIC_REACTION':
      return { ...common, ...setupAtomicReaction(players) };
    case 'WORD_CLASH':
    default:
      return { ...common, ...setupWordClash(players) };
  }
};
