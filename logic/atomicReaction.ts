import { Player, AtomicReactionState, AtomicReactionCell } from "../types";

export const setupAtomicReaction = (players: Player[]): { atomicReaction: AtomicReactionState, rows: number, cols: number } => {
  const rows = 8, cols = 8;
  const board: AtomicReactionCell[][] = Array(rows).fill(null).map(() => Array(cols).fill(null).map(() => ({ owner: null, dots: 0 })));
  const hasMadeFirstMove: Record<Player, boolean> = {};
  players.forEach((p, i) => {
    hasMadeFirstMove[p] = false;
    if (i === 0) board[0][0] = { owner: p, dots: 1 };
    if (i === 1) board[rows - 1][cols - 1] = { owner: p, dots: 1 };
    if (i === 2) board[0][cols - 1] = { owner: p, dots: 1 };
    if (i === 3) board[rows - 1][0] = { owner: p, dots: 1 };
  });
  return {
    rows,
    cols,
    atomicReaction: { board, hasMadeFirstMove, explodingCells: [] }
  };
};

export const processAtomicExplosions = (board: AtomicReactionCell[][], player: Player): { board: AtomicReactionCell[][], exploded: { r: number, c: number }[] } => {
  const nextBoard = board.map(row => row.map(cell => ({ ...cell })));
  const exploded: { r: number, c: number }[] = [];
  let hasExplosions = true;
  const rows = nextBoard.length, cols = nextBoard[0].length;
  while (hasExplosions) {
    hasExplosions = false;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (nextBoard[r][c].dots >= 4) {
          hasExplosions = true;
          exploded.push({ r, c });
          nextBoard[r][c].dots -= 4;
          if (nextBoard[r][c].dots === 0) nextBoard[r][c].owner = null;
          [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([dr, dc]) => {
            const nr = r + dr, nc = c + dc;
            if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
              nextBoard[nr][nc].owner = player;
              nextBoard[nr][nc].dots += 1;
            }
          });
        }
      }
    }
  }
  return { board: nextBoard, exploded };
};
