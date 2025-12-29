import { Player, ChessState, ChessPiece, PieceType } from "../types";

export const setupChess = (players: Player[]): { chess: ChessState, rows: number, cols: number } => {
  const rows = 8, cols = 8;
  const board: (ChessPiece | null)[][] = Array(rows).fill(null).map(() => Array(cols).fill(null));
  const chessPlayers = players.slice(0, 2);
  const p1 = chessPlayers[0], p2 = chessPlayers[1] || 'P2';
  
  const customLayout: PieceType[] = ['r', 'n', 'b', 'k', 'q', 'b', 'n', 'r']; 
  for (let c = 0; c < 8; c++) {
    board[1][c] = { type: 'p', player: p2 };
    board[6][c] = { type: 'p', player: p1 };
  }
  customLayout.forEach((type, c) => {
    board[0][c] = { type, player: p2 };
    board[7][c] = { type, player: p1 };
  });

  const initialTime = 600; 
  return {
    rows,
    cols,
    chess: { 
      board, 
      check: null, 
      captured: { [p1]: [], [p2]: [] }, 
      moveHistory: [],
      timerEnabled: true,
      initialTime: initialTime,
      playerTimes: { [p1]: initialTime, [p2]: initialTime },
      timeOutPlayer: null
    }
  };
};

export const getChessLegalMoves = (board: (ChessPiece | null)[][], r: number, c: number, checkTest = false): { r: number, c: number }[] => {
  const piece = board[r][c];
  if (!piece) return [];
  const moves: { r: number, c: number }[] = [];
  const pId = piece.player;
  const isP1 = pId === 'P1'; 
  const isEnemy = (nr: number, nc: number) => { const p = board[nr][nc]; return p !== null && p.player !== pId; };
  const isFriendly = (nr: number, nc: number) => { const p = board[nr][nc]; return p !== null && p.player === pId; };
  const isEmpty = (nr: number, nc: number) => board[nr][nc] === null;

  const nrValid = (row: number) => row >= 0 && row < 8;
  const ncValid = (col: number) => col >= 0 && col < 8;

  const willBeInCheck = (b: (ChessPiece | null)[][], pid: Player, fR: number, fC: number, tR: number, tC: number) => {
    const tempBoard = b.map(row => row.map(cell => cell ? { ...cell } : null));
    tempBoard[tR][tC] = tempBoard[fR][fC];
    tempBoard[fR][fC] = null;
    return isPlayerInCheck(tempBoard, pid);
  };

  const addMove = (nr: number, nc: number) => {
    if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
      if (!isFriendly(nr, nc)) {
        if (checkTest || !willBeInCheck(board, pId, r, c, nr, nc)) moves.push({ r: nr, c: nc });
        return !isEmpty(nr, nc);
      }
    }
    return true;
  };

  switch (piece.type) {
    case 'p':
      const dir = isP1 ? -1 : 1;
      if (nrValid(r + dir) && isEmpty(r + dir, c)) {
        if (checkTest || !willBeInCheck(board, pId, r, c, r + dir, c)) moves.push({ r: r + dir, c });
        if (r === (isP1 ? 6 : 1) && isEmpty(r + dir * 2, c)) if (checkTest || !willBeInCheck(board, pId, r, c, r + dir * 2, c)) moves.push({ r: r + dir * 2, c });
      }
      [c - 1, c + 1].forEach(nc => { if (nrValid(r + dir) && ncValid(nc) && isEnemy(r + dir, nc)) if (checkTest || !willBeInCheck(board, pId, r, c, r + dir, nc)) moves.push({ r: r + dir, c: nc }); });
      break;
    case 'r': [[1,0],[-1,0],[0,1],[0,-1]].forEach(([dr,dc])=>{ for(let i=1;i<8;i++){ if(addMove(r+dr*i,c+dc*i)) break; } }); break;
    case 'n': [[2,1],[2,-1],[-2,1],[-2,-1],[1,2],[1,-2],[-1,2],[-1,-2]].forEach(([dr,dc])=>addMove(r+dr,c+dc)); break;
    case 'b': [[1,1],[1,-1],[-1,1],[-1,-1]].forEach(([dr,dc])=>{ for(let i=1;i<8;i++){ if(addMove(r+dr*i,c+dc*i)) break; } }); break;
    case 'q': [[1,1],[1,-1],[-1,1],[-1,-1],[1,0],[-1,0],[0,1],[0,-1]].forEach(([dr,dc])=>{ for(let i=1;i<8;i++){ if(addMove(r+dr*i,c+dc*i)) break; } }); break;
    case 'k': [[1,1],[1,-1],[-1,1],[-1,-1],[1,0],[-1,0],[0,1],[0,-1]].forEach(([dr,dc])=>addMove(r+dr,c+dc)); break;
  }
  return moves;
};

export const isPlayerInCheck = (board: (ChessPiece | null)[][], pId: Player) => {
  let kPos = { r: -1, c: -1 };
  board.forEach((row, r) => row.forEach((cell, c) => { if (cell && cell.type === 'k' && cell.player === pId) kPos = { r, c }; }));
  if (kPos.r === -1) return false;
  const enemyId = pId === 'P1' ? 'P2' : 'P1';
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const cell = board[r][c];
      if (cell && cell.player === enemyId) if (getChessLegalMoves(board, r, c, true).some(m => m.r === kPos.r && m.c === kPos.c)) return true;
    }
  }
  return false;
};
