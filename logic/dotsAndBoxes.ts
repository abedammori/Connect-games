import { Player, DotsAndBoxesState } from "../types";

export const setupDotsAndBoxes = (): { dotsAndBoxes: DotsAndBoxesState, rows: number, cols: number } => {
  const rows = 9, cols = 9;
  return {
    rows,
    cols,
    dotsAndBoxes: {
      horizontalLines: Array(rows + 1).fill(null).map(() => Array(cols).fill(null)),
      verticalLines: Array(rows).fill(null).map(() => Array(cols + 1).fill(null)),
      boxes: Array(rows).fill(null).map(() => Array(cols).fill(null)),
    }
  };
};

export const checkAndFillBoxes = (
  type: 'h' | 'v',
  r: number,
  c: number,
  hLines: (Player | null)[][],
  vLines: (Player | null)[][],
  boxes: (Player | null)[][],
  player: Player
): { filled: number, nextBoxes: (Player | null)[][] } => {
  const nextBoxes = boxes.map(row => [...row]);
  let filled = 0;

  const check = (br: number, bc: number) => {
    if (br < 0 || br >= 9 || bc < 0 || bc >= 9 || nextBoxes[br][bc]) return;
    if (hLines[br][bc] && hLines[br + 1][bc] && vLines[br][bc] && vLines[br][bc + 1]) {
      nextBoxes[br][bc] = player;
      filled++;
    }
  };

  if (type === 'h') {
    check(r - 1, c);
    check(r, c);
  } else {
    check(r, c - 1);
    check(r, c);
  }

  return { filled, nextBoxes };
};
