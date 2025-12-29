import { Player, Connect4State } from "../types";

export const setupConnect4 = (): { connect4: Connect4State, rows: number, cols: number } => {
  const rows = 6, cols = 7;
  return {
    rows,
    cols,
    connect4: {
      board: Array(rows).fill(null).map(() => Array(cols).fill(null)),
      winningLine: null,
    }
  };
};

export const checkConnect4Win = (board: (Player | null)[][], player: Player) => {
  const rows = board.length, cols = board[0].length;
  const check = (r: number, c: number, dr: number, dc: number) => {
    const line = [];
    for (let i = 0; i < 4; i++) {
      const nr = r + i * dr, nc = c + i * dc;
      if (nr < 0 || nr >= rows || nc < 0 || nc >= cols || board[nr][nc] !== player) return null;
      line.push({ r: nr, c: nc });
    }
    return line;
  };
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const h = check(r, c, 0, 1), v = check(r, c, 1, 0), d1 = check(r, c, 1, 1), d2 = check(r, c, 1, -1);
      if (h) return h; if (v) return v; if (d1) return d1; if (d2) return d2;
    }
  }
  return null;
};
