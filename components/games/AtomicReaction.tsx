import React from 'react';
import { GameComponentProps, PLAYER_CONFIGS } from '../../types';
import { playSound } from '../../utils/audio';
import { processAtomicExplosions } from '../../logic/atomicReaction';
import { Atom } from 'lucide-react';

const AtomicReaction: React.FC<GameComponentProps> = ({ gameState, myPlayerId, isLocalMode, onMove }) => {
  const isMyTurn = isLocalMode || gameState.currentPlayer === myPlayerId;
  const ar = gameState.atomicReaction!;

  const handleClick = (r: number, c: number) => {
    if (gameState.isFinished || !isMyTurn) return;
    if (ar.board[r][c].owner !== gameState.currentPlayer) { playSound('ERROR'); return; }

    const nextBoard = ar.board.map(row => row.map(cell => ({ ...cell })));
    nextBoard[r][c].dots += 1;
    const explosionRes = processAtomicExplosions(nextBoard, gameState.currentPlayer);
    if (explosionRes.exploded.length > 0) playSound('EXPLOSION'); else playSound('CLICK');

    const nextFirstMoves = { ...ar.hasMadeFirstMove, [gameState.currentPlayer]: true };
    const nextScores: Record<string, number> = {};
    gameState.players.forEach(p => nextScores[p] = 0);
    explosionRes.board.flat().forEach(cell => { if (cell.owner) nextScores[cell.owner] = (nextScores[cell.owner] || 0) + 1; });

    let isFinished = gameState.players.every(p => nextFirstMoves[p]) && gameState.players.filter(p => nextScores[p] > 0).length <= 1;
    if (isFinished) playSound('WIN');

    onMove({
      ...gameState,
      atomicReaction: { board: explosionRes.board, hasMadeFirstMove: nextFirstMoves, explodingCells: explosionRes.exploded.map((coord, i) => ({ ...coord, id: `${coord.r}-${coord.c}-${Date.now()}-${i}` })) },
      scores: nextScores,
      currentPlayer: isFinished ? gameState.currentPlayer : gameState.players[(gameState.players.indexOf(gameState.currentPlayer) + 1) % gameState.players.length],
      isFinished,
      lastMove: { type: 'reaction', r, c, playerId: gameState.currentPlayer }
    });
  };

  return (
    <div className="flex flex-col items-center gap-6 animate-in fade-in slide-in-from-bottom-4">
      <div className="flex items-center gap-4 bg-slate-800/50 px-6 py-3 rounded-2xl border border-slate-700">
        <Atom className="text-rose-400 animate-spin-slow" size={20} />
        <div className="flex flex-col">
          <h2 className="text-xs font-black text-white uppercase tracking-widest">Atomic Reaction</h2>
          <p className="text-[8px] text-slate-400 font-bold uppercase tracking-tighter">Chain reactions trigger at 4 dots</p>
        </div>
      </div>
      <div className="grid grid-cols-8 gap-1 bg-slate-950/80 p-3 rounded-[2rem] border-2 border-slate-800 shadow-2xl relative max-w-full overflow-hidden">
        {ar.board.map((row, r) => row.map((cell, c) => {
          const owner = cell.owner, config = owner ? PLAYER_CONFIGS[owner] : null;
          const isExploding = ar.explodingCells.some(e => e.r === r && e.c === c);
          return (
            <button key={`${r}-${c}`} onClick={() => handleClick(r, c)} className={`w-8 h-8 md:w-11 md:h-11 rounded-lg border flex items-center justify-center transition-all relative overflow-hidden ${!owner ? 'bg-slate-900 border-slate-800/50 hover:bg-slate-800' : `${config!.color}/20 ${config!.borderColor}/30 hover:scale-105 active:scale-95`} ${cell.dots === 3 ? 'animate-critical' : ''}`}>
              {isExploding && (
                <>
                  <div className="absolute inset-0 animate-shockwave border-white border-2 rounded-full pointer-events-none z-20" />
                  <div className="beam-u bg-white" /><div className="beam-d bg-white" /><div className="beam-l bg-white" /><div className="beam-r bg-white" />
                </>
              )}
              {owner && (
                <div className={`w-6 h-6 md:w-9 md:h-9 rounded-full flex items-center justify-center animate-pop ${config!.color} ${cell.dots === 3 ? 'animate-shake scale-110' : ''}`}>
                  <div className={`grid ${cell.dots > 1 ? 'grid-cols-2' : 'grid-cols-1'} gap-0.5 pointer-events-none scale-75`}>
                    {Array.from({ length: cell.dots }).map((_, i) => (
                      <div key={i} className="w-1.5 h-1.5 bg-white rounded-full animate-orbit" />
                    ))}
                  </div>
                </div>
              )}
            </button>
          );
        }))}
      </div>
    </div>
  );
};
export default AtomicReaction;