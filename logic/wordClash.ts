import { Player, WordClashState } from "../types";

const ALPHABET = "AAAAAAAAAEEEEEEEEEEEEIIIIIIIIIOOOOOOOOUUUUBCDFGHJKLMNPQRSTVWXYZRRRRRSSSSSSTTTTTTLLLLLDDDNNN";

export const generateRandomGrid = (size: number) => {
  const grid = [];
  for (let r = 0; r < size; r++) {
    const row = [];
    for (let c = 0; c < size; c++) {
      row.push(ALPHABET[Math.floor(Math.random() * ALPHABET.length)]);
    }
    grid.push(row);
  }
  return grid;
};

export const setupWordClash = (players: Player[]): { wordClash: WordClashState, rows: number, cols: number } => {
  const size = 5;
  const owners: (Player | null)[][ ] = Array(size).fill(null).map(() => Array(size).fill(null));
  const wcPlayers = players.slice(0, 2);
  if (wcPlayers.length >= 2) {
    for (let c = 0; c < size; c++) {
      owners[0][c] = wcPlayers[1];
      owners[size - 1][c] = wcPlayers[0];
    }
  }
  return {
    rows: size,
    cols: size,
    wordClash: {
      grid: generateRandomGrid(size),
      owners,
      usedWords: []
    }
  };
};

export const isLetterLocked = (r: number, c: number, owners: (Player | null)[][]) => {
  const owner = owners[r][c];
  if (!owner) return false;
  return [[-1, 0], [1, 0], [0, -1], [0, 1]].every(([dr, dc]) => {
    const nr = r + dr, nc = c + dc;
    if (nr >= 0 && nr < owners.length && nc >= 0 && nc < owners[0].length) return owners[nr][nc] === owner;
    return true;
  });
};

export const isCellReachable = (r: number, c: number, player: Player, owners: (Player | null)[][]) => {
  if (owners[r][c] === player) return true;
  return [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]].some(([dr, dc]) => {
    const nr = r + dr, nc = c + dc;
    return nr >= 0 && nr < owners.length && nc >= 0 && nc < owners[0].length && owners[nr][nc] === player;
  });
};
