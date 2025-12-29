import React from 'react';
import { GameComponentProps, PLAYER_CONFIGS } from '../../types';
import { playSound } from '../../utils/audio';
import { checkConnect4Win } from '../../logic/connect4';

const Connect4: React.FC<GameComponentProps> = ({ gameState, myPlayerId, isLocalMode, onMove }) => {
  const isMyTurn = isLocalMode || gameState.currentPlayer === myPlayerId;
  const isFlipped = !isLocalMode && myPlayerId === 'P2';
  const board = gameState.connect4!.board;

  const handleDrop = (col: number) => {
    if (gameState.isFinished || !isMyTurn) return;
    let row = -1;
    for (let r = 5; r >= 0; r--) { if (!board[r][col]) { row = r; break; } }
    if (row === -1) { playSound('ERROR'); return; }
    
    const nextBoard = board.map(r => [...r]); 
    nextBoard[row][col] = gameState.currentPlayer;
    const win = checkConnect4Win(nextBoard, gameState.currentPlayer);
    const finished = !!win || nextBoard.every(r => r.every(c => c !== null));
    const nextScores = { ...gameState.scores }; 
    if (win) { nextScores[gameState.currentPlayer] = (nextScores[gameState.currentPlayer] as number) + 1; playSound('WIN'); } else playSound('CLICK');

    onMove({ 
      ...gameState, 
      connect4: { board: nextBoard, winningLine: win }, 
      scores: nextScores, 
      currentPlayer: finished ? gameState.currentPlayer : gameState.players[(gameState.players.indexOf(gameState.currentPlayer) + 1) % gameState.players.length], 
      isFinished: finished, 
      lastMove: { type: 'drop', r: row, c: col, playerId: gameState.currentPlayer } 
    });
  };

  return (
    <div className="flex flex-col gap-4 items-center py-4 animate-in slide-in-from-bottom-4 duration-500 max-w-full">
      <div className="flex justify-center gap-2 md:gap-3">
        {Array.from({ length: 7 }).map((_, vc) => {
          const c = isFlipped ? 6 - vc : vc;
          return (
            <button key={vc} onClick={() => handleDrop(c)} className="w-9 h-7 md:w-11 md:h-9 bg-slate-800 rounded-xl hover:bg-indigo-500/20 border border-slate-700 flex items-center justify-center group transition-all duration-300 hover:-translate-y-1">
              <div className={`w-2 h-2 md:w-2.5 md:h-2.5 rounded-full ${PLAYER_CONFIGS[gameState.currentPlayer].color} group-hover:scale-150 transition-all`} />
            </button>
          );
        })}
      </div>
      <div className="bg-indigo-900/10 p-3 md:p-5 rounded-[2rem] md:rounded-[2.5rem] border border-white/5 shadow-inner">
        <div className="grid grid-cols-7 gap-1.5 md:gap-3">
          {board.map((row, r) => Array.from({ length: 7 }).map((_, vc) => {
            const c = isFlipped ? 6 - vc : vc;
            const cell = row[c];
            const isL = gameState.lastMove?.type === 'drop' && gameState.lastMove.r === r && gameState.lastMove.c === c;
            const isW = gameState.connect4?.winningLine?.some(p => p.r === r && p.c === c);
            const config = cell ? PLAYER_CONFIGS[cell] : null;
            return (
              <div key={`${r}-${c}`} className="w-8 h-8 md:w-11 md:h-11 bg-slate-900/80 rounded-full border border-slate-800 flex items-center justify-center shadow-lg">
                {cell && <div className={`w-6 h-6 md:w-9 md:h-9 rounded-full animate-drop shadow-lg ${config!.color} ${isW?'ring-4 ring-yellow-400 animate-pulse':isL?'ring-2 ring-white':''}`} />}
              </div>
            );
          }))}
        </div>
      </div>
    </div>
  );
};
export default Connect4;