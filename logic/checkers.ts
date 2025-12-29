import { Player, CheckersState, CheckersPiece } from "../types";

export interface CheckersMove {
  r: number;
  c: number;
  capture?: { r: number, c: number };
}

export const setupCheckers = (players: Player[]): { checkers: CheckersState, rows: number, cols: number, scores: Record<Player, number> } => {
  const rows = 8, cols = 8;
  const board: (CheckersPiece | null)[][] = Array(rows).fill(null).map(() => Array(cols).fill(null));
  const checkersPlayers = players.slice(0, 2);
  const p1 = checkersPlayers[0], p2 = checkersPlayers[1] || 'P2';
  
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if ((r + c) % 2 !== 0) {
        if (r < 3) board[r][c] = { type: 'pawn', player: p2 };
        else if (r > 4) board[r][c] = { type: 'pawn', player: p1 };
      }
    }
  }
  return {
    rows,
    cols,
    checkers: { 
      board, 
      moveHistory: [],
      rules: {
        mandatoryCaptures: true,
        flyingKings: false,
        backCaptures: false
      }
    },
    scores: { [p1]: 12, [p2]: 12 }
  };
};

export const getCheckersLegalMovesForPiece = (
  board: (CheckersPiece | null)[][], 
  r: number, 
  c: number,
  mustCapture: boolean,
  rules: { flyingKings: boolean, backCaptures: boolean }
): CheckersMove[] => {
  const piece = board[r][c];
  if (!piece) return [];
  const moves: CheckersMove[] = [];
  const pId = piece.player;
  const isP1 = pId === 'P1';
  const moveDirs = [[-1, -1], [-1, 1], [1, -1], [1, 1]];

  if (piece.type === 'king' && rules.flyingKings) {
    moveDirs.forEach(([dr, dc]) => {
      let enemyFound = false;
      let capturePos: { r: number, c: number } | undefined = undefined;
      for (let i = 1; i < 8; i++) {
        const nr = r + dr * i, nc = c + dc * i;
        if (nr < 0 || nr >= 8 || nc < 0 || nc >= 8) break;
        const target = board[nr][nc];
        if (!enemyFound) {
          if (target === null) {
            if (!mustCapture) moves.push({ r: nr, c: nc });
          } else if (target.player !== pId) {
            enemyFound = true;
            capturePos = { r: nr, c: nc };
          } else break;
        } else {
          if (target === null) moves.push({ r: nr, c: nc, capture: capturePos });
          else break;
        }
      }
    });
  } else {
    const canMoveBack = piece.type === 'king';
    const canCaptureBack = piece.type === 'king' || rules.backCaptures;
    moveDirs.forEach(([dr, dc]) => {
      const nr = r + dr, nc = c + dc;
      if (nr < 0 || nr >= 8 || nc < 0 || nc >= 8) return;
      const isForward = isP1 ? dr < 0 : dr > 0;
      const target = board[nr][nc];
      if (target === null) {
        if (!mustCapture && (isForward || canMoveBack)) moves.push({ r: nr, c: nc });
      } else if (target.player !== pId) {
        if (isForward || canCaptureBack) {
          const jr = nr + dr, jc = nc + dc;
          if (jr >= 0 && jr < 8 && jc >= 0 && jc < 8 && board[jr][jc] === null) {
            moves.push({ r: jr, c: jc, capture: { r: nr, c: nc } });
          }
        }
      }
    });
  }
  return mustCapture ? moves.filter(m => m.capture) : moves;
};

export const getAllCheckersLegalMoves = (board: (CheckersPiece | null)[][], player: Player, rules: { mandatoryCaptures: boolean, flyingKings: boolean, backCaptures: boolean }): Record<string, CheckersMove[]> => {
  const captures: Record<string, CheckersMove[]> = {};
  const regulars: Record<string, CheckersMove[]> = {};
  let anyCaptureAvailable = false;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c]?.player === player) {
        const pieceMoves = getCheckersLegalMovesForPiece(board, r, c, false, rules);
        const pieceCaptures = pieceMoves.filter(m => m.capture);
        if (pieceCaptures.length > 0) {
          anyCaptureAvailable = true;
          captures[`${r}-${c}`] = pieceCaptures;
        } else regulars[`${r}-${c}`] = pieceMoves;
      }
    }
  }
  return (rules.mandatoryCaptures && anyCaptureAvailable) ? captures : (anyCaptureAvailable ? { ...regulars, ...captures } : regulars);
};
