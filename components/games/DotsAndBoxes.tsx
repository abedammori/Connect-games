import React from 'react';
import { GameComponentProps, PLAYER_CONFIGS } from '../../types';
import { playSound } from '../../utils/audio';
import { checkAndFillBoxes } from '../../logic/dotsAndBoxes';

const DotsAndBoxes: React.FC<GameComponentProps> = ({ gameState, myPlayerId, isLocalMode, onMove }) => {
  const isMyTurn = isLocalMode || gameState.currentPlayer === myPlayerId;
  const db = gameState.dotsAndBoxes!;

  const handleLineClick = (type: 'h' | 'v', r: number, c: number) => {
    if (gameState.isFinished || !isMyTurn) return;
    if ((type === 'h' ? db.horizontalLines : db.verticalLines)[r][c]) { playSound('ERROR'); return; }
    
    const nextH = db.horizontalLines.map(row => [...row]);
    const nextV = db.verticalLines.map(row => [...row]);
    const active = gameState.currentPlayer;

    if (type === 'h') nextH[r][c] = active; else nextV[r][c] = active;
    
    const { filled, nextBoxes } = checkAndFillBoxes(type, r, c, nextH, nextV, db.boxes, active);
    const nextScores = { ...gameState.scores };
    if (filled > 0) {
      nextScores[active] = (nextScores[active] as number) + filled;
      playSound('SUCCESS');
    } else {
      playSound('CLICK');
    }

    const isFinished = Object.values(nextScores).reduce((a, b) => (a as number) + (b as number), 0) === 81;
    if (isFinished) playSound('WIN');
    
    const nextPlayer = filled > 0 ? active : gameState.players[(gameState.players.indexOf(active) + 1) % gameState.players.length];
    onMove({ 
      ...gameState, 
      dotsAndBoxes: { horizontalLines: nextH, verticalLines: nextV, boxes: nextBoxes }, 
      scores: nextScores, currentPlayer: nextPlayer, isFinished, 
      lastMove: { type, r, c, playerId: active } 
    });
  };

  return (
    <div className="db-board-container" style={{ gridTemplateRows: `repeat(19, auto)`, gridTemplateColumns: `repeat(19, auto)` }}>
      {Array.from({ length: 19 }).map((_, r) => Array.from({ length: 19 }).map((_, c) => {
        const isDot = r%2===0 && c%2===0, isH = r%2===0 && c%2!==0, isV = r%2!==0 && c%2===0, isB = r%2!==0 && c%2!==0;
        if (isDot) return <div key={`${r}-${c}`} className="db-dot-cell bg-slate-700 rounded-full" />;
        if (isH) {
          const row=r/2, col=(c-1)/2, owner=db.horizontalLines[row][col], isL=gameState.lastMove?.type==='h'&&gameState.lastMove.r===row&&gameState.lastMove.c===col;
          const config = owner ? PLAYER_CONFIGS[owner] : null;
          return <div key={`${r}-${c}`} onClick={()=>handleLineClick('h', row, col)} className="db-h-cell cursor-pointer flex items-center justify-center group"><div className={`w-full h-1.5 rounded-full transition-all duration-300 ${isL?'bg-white shadow-[0_0_15px_white] scale-x-110 z-10 animate-pop':owner?`${config!.color} shadow-lg`:'bg-slate-800/50 group-hover:bg-slate-700'}`} /></div>;
        }
        if (isV) {
          const row=(r-1)/2, col=c/2, owner=db.verticalLines[row][col], isL=gameState.lastMove?.type==='v'&&gameState.lastMove.r===row&&gameState.lastMove.c===col;
          const config = owner ? PLAYER_CONFIGS[owner] : null;
          return <div key={`${r}-${c}`} onClick={()=>handleLineClick('v', row, col)} className="db-v-cell cursor-pointer flex items-center justify-center group"><div className={`h-full w-1.5 rounded-full transition-all duration-300 ${isL?'bg-white shadow-[0_0_15px_white] scale-y-110 z-10 animate-pop':owner?`${config!.color} shadow-lg`:'bg-slate-800/50 group-hover:bg-slate-700'}`} /></div>;
        }
        if (isB) {
          const owner=db.boxes[(r-1)/2][(c-1)/2], config = owner ? PLAYER_CONFIGS[owner] : null;
          return <div key={`${r}-${c}`} className={`db-box-cell flex items-center justify-center transition-all duration-500 ${owner?`${config!.color}/20 animate-pop`:''}`}>{owner && <div className={`w-2/3 h-2/3 rounded-md flex items-center justify-center font-black text-[8px] border ${config!.borderColor}/20 ${config!.textColor} animate-pop`}>{owner}</div>}</div>;
        }
        return null;
      }))}
    </div>
  );
};
export default DotsAndBoxes;