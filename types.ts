
export type Player = string; // Using string IDs like 'P1', 'P2', 'P3', etc.
export type GameRole = 'HOST' | 'GUEST' | 'SOLO';
export type GameType = 'DOTS_AND_BOXES' | 'CONNECT4' | 'WORD_CLASH' | 'ARABIC_WORDS' | 'ATOMIC_REACTION' | 'CHESS' | 'CHECKERS';

export interface LastMove {
  type: 'h' | 'v' | 'drop' | 'word' | 'categories' | 'reaction' | 'chess' | 'checkers';
  r?: number;
  c?: number;
  fromR?: number;
  fromC?: number;
  toR?: number;
  toC?: number;
  word?: string;
  playerId?: Player;
}

export type PieceType = 'p' | 'r' | 'n' | 'b' | 'q' | 'k';
export interface ChessPiece {
  type: PieceType;
  player: Player;
}

export interface ChessState {
  board: (ChessPiece | null)[][];
  check: Player | null;
  captured: Record<Player, PieceType[]>;
  moveHistory: string[];
  // Chess Timer additions
  timerEnabled: boolean;
  initialTime: number; // in seconds
  playerTimes: Record<Player, number>;
  timeOutPlayer: Player | null;
}

export interface CheckersPiece {
  type: 'pawn' | 'king';
  player: Player;
}

export interface CheckersState {
  board: (CheckersPiece | null)[][];
  moveHistory: string[];
  rules: {
    mandatoryCaptures: boolean;
    flyingKings: boolean;
    backCaptures: boolean;
  };
}

export interface DotsAndBoxesState {
  horizontalLines: (Player | null)[][];
  verticalLines: (Player | null)[][];
  boxes: (Player | null)[][];
}

export interface Connect4State {
  board: (Player | null)[][];
  winningLine: { r: number, c: number }[] | null;
}

export interface WordClashState {
  grid: string[][];
  owners: (Player | null)[][];
  usedWords: string[];
}

export interface AtomicReactionCell {
  owner: Player | null;
  dots: number;
}

export interface AtomicReactionState {
  board: AtomicReactionCell[][];
  hasMadeFirstMove: Record<Player, boolean>;
  explodingCells: { r: number, c: number, id: string }[];
}

export interface ArabicAnswers {
  name: string;
  animal: string;
  plant: string;
  object: string;
  country: string;
}

export interface ValidationResult {
  name: boolean;
  animal: boolean;
  plant: boolean;
  object: boolean;
  country: boolean;
}

export interface ArabicWordsState {
  currentLetter: string;
  round: number;
  isRoundActive: boolean;
  isReady: Record<Player, boolean>;
  isValidating: boolean;
  whoStopped: Player | null;
  answers: Record<Player, ArabicAnswers>;
  validations: Record<Player, ValidationResult>;
  history: {
    letter: string;
    roundAnswers: Record<Player, ArabicAnswers>;
    roundScores: Record<Player, number>;
  }[];
}

export interface GameState {
  type: GameType;
  rows: number;
  cols: number;
  dotsAndBoxes?: DotsAndBoxesState;
  connect4?: Connect4State;
  wordClash?: WordClashState;
  arabicWords?: ArabicWordsState;
  atomicReaction?: AtomicReactionState;
  chess?: ChessState;
  checkers?: CheckersState;
  players: Player[];
  currentPlayer: Player;
  scores: Record<Player, number>;
  playerNames: Record<Player, string>;
  isFinished: boolean;
  lastMove: LastMove | null;
}

export interface GameComponentProps {
  gameState: GameState;
  myPlayerId: Player;
  isLocalMode: boolean;
  onMove: (nextState: GameState, type?: 'MOVE' | 'SYNC_STATE' | 'RESET' | 'SUBMIT_ARABIC_ANSWERS' | 'REQUEST_STOP') => void;
  broadcastStateChange: (state: GameState, type?: any) => void;
}

export const PLAYER_CONFIGS: Record<string, { color: string, borderColor: string, textColor: string, accentColor: string }> = {
  P1: { color: 'bg-indigo-500', borderColor: 'border-indigo-500', textColor: 'text-indigo-400', accentColor: '#6366f1' },
  P2: { color: 'bg-rose-500', borderColor: 'border-rose-500', textColor: 'text-rose-400', accentColor: '#f43f5e' },
  P3: { color: 'bg-emerald-500', borderColor: 'border-emerald-500', textColor: 'text-emerald-400', accentColor: '#10b981' },
  P4: { color: 'bg-amber-500', borderColor: 'border-amber-500', textColor: 'text-amber-400', accentColor: '#f59e0b' },
  P5: { color: 'bg-purple-500', borderColor: 'border-purple-500', textColor: 'text-purple-400', accentColor: '#a855f7' },
  P6: { color: 'bg-cyan-500', borderColor: 'border-cyan-500', textColor: 'text-cyan-400', accentColor: '#06b6d4' },
};
