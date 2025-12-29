import React, { useState } from 'react';
import { GameComponentProps, PLAYER_CONFIGS } from '../../types';
import { playSound } from '../../utils/audio';
import { getChessLegalMoves, isPlayerInCheck } from '../../logic/chess';
import { ScrollText, History, Settings, Timer } from 'lucide-react';

const CHESS_ICONS: Record<string, string> = {
  'wp': '♙', 'wr': '♖', 'wn': '♘', 'wb': '♗', 'wq': '♕', 'wk': '♔',
  'bp': '♟', 'br': '♜', 'bn': '♞', 'bb': '♝', 'bq': '♛', 'bk': '♚',
};

const TIME_OPTIONS = [
  { label: '1m', value: 60 },
  { label: '3m', value: 180 },
  { label: '5m', value: 300 },
  { label: '10m', value: 600 },
  { label: '30m', value: 1800 },
];

const Chess: React.FC<GameComponentProps> = ({ gameState, myPlayerId, isLocalMode, onMove }) => {
  const [selected, setSelected] = useState<{r: number, c: number} | null>(null);
  const isMyTurn = isLocalMode || gameState.currentPlayer === myPlayerId;
  const isFlipped = !isLocalMode && myPlayerId === 'P2';
  const ch = gameState.chess!;

  const getCoordString = (r: number, c: number) => {
    const file = String.fromCharCode(97 + c);
    const rank = 8 - r;
    return `${file}${rank}`;
  };

  const handleUpdateSettings = (updates: Partial<typeof ch>) => {
    if (ch.moveHistory.length > 0) return;
    onMove({
      ...gameState,
      chess: { ...ch, ...updates }
    }, 'SYNC_STATE');
  };

  const handleClick = (r: number, c: number) => {
    if (gameState.isFinished || !isMyTurn) return;
    const piece = ch.board[r][c];

    if (selected) {
      const moves = getChessLegalMoves(ch.board, selected.r, selected.c);
      if (moves.some(m => m.r === r && m.c === c)) {
        const nextBoard = ch.board.map(row => row.map(cell => cell ? { ...cell } : null));
        const moving = nextBoard[selected.r][selected.c]!, target = nextBoard[r][c];
        const nextCaptured = { ...ch.captured };
        
        if (target) { 
          nextCaptured[gameState.currentPlayer] = [...nextCaptured[gameState.currentPlayer], target.type]; 
          playSound('EXPLOSION'); 
        } else {
          playSound('CLICK');
        }

        const moveStr = `${getCoordString(selected.r, selected.c)} → ${getCoordString(r, c)}`;
        nextBoard[r][c] = moving; 
        nextBoard[selected.r][selected.c] = null;
        if (moving.type === 'p' && (r === 0 || r === 7)) moving.type = 'q';
        
        const opponent = gameState.players.find(p => p !== gameState.currentPlayer)!;
        const inCheck = isPlayerInCheck(nextBoard, opponent);
        const isFinished = target?.type === 'k';
        const nextPlayer = isFinished ? gameState.currentPlayer : gameState.players[(gameState.players.indexOf(gameState.currentPlayer) + 1) % gameState.players.length];
        
        onMove({ 
          ...gameState, 
          chess: { 
            ...ch, 
            board: nextBoard, 
            captured: nextCaptured, 
            check: inCheck ? opponent : null, 
            moveHistory: [...ch.moveHistory, moveStr] 
          }, 
          currentPlayer: nextPlayer, 
          isFinished, 
          lastMove: { type: 'chess', fromR: selected.r, fromC: selected.c, toR: r, toC: c, playerId: gameState.currentPlayer } 
        });
        
        setSelected(null); 
        if (isFinished) playSound('WIN');
        return;
      }
    }
    
    if (piece?.player === gameState.currentPlayer) { 
      setSelected({ r, c }); 
      playSound('CLICK'); 
    } else {
      setSelected(null);
    }
  };

  const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  const ranks = ['8', '7', '6', '5', '4', '3', '2', '1'];

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="flex flex-col lg:flex-row items-start gap-8 animate-in fade-in slide-in-from-bottom-4 w-full justify-center px-4">
      {ch.moveHistory.length === 0 && !gameState.isFinished && (
        <div className="absolute top-0 left-0 right-0 z-20 flex justify-center p-4">
          <div className="bg-slate-900/90 border border-slate-700 backdrop-blur-xl p-4 rounded-3xl shadow-2xl flex flex-wrap items-center gap-6 animate-in slide-in-from-top-4">
            <div className="flex items-center gap-3">
              <Settings size={18} className="text-slate-400" />
              <span className="text-[10px] font-black uppercase text-slate-300 tracking-widest">Clock Settings</span>
            </div>
            <div className="flex items-center gap-2">
               <button onClick={() => handleUpdateSettings({ timerEnabled: !ch.timerEnabled })} className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase transition-all ${ch.timerEnabled ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-400'}`}>
                 {ch.timerEnabled ? 'Timer ON' : 'Timer OFF'}
               </button>
            </div>
            {ch.timerEnabled && (
              <div className="flex items-center gap-2">
                {TIME_OPTIONS.map(opt => (
                  <button key={opt.value} onClick={() => handleUpdateSettings({ initialTime: opt.value, playerTimes: { P1: opt.value, P2: opt.value } })} className={`px-3 py-1.5 rounded-lg text-[10px] font-black transition-all ${ch.initialTime === opt.value ? 'bg-white text-slate-950 scale-110' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'}`}>
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <div className="flex flex-col items-center">
        <div className="flex justify-between w-full mb-4 px-2 opacity-60">
           <div className="flex items-center gap-2">
              <div className={`w-3 h-3 rounded-full ${PLAYER_CONFIGS[isFlipped ? 'P1' : 'P2'].color}`} />
              <span className="text-[10px] font-black uppercase tracking-tighter text-slate-400">
                {gameState.playerNames[isFlipped ? 'P1' : 'P2']}
              </span>
           </div>
           {ch.timerEnabled && (
             <div className={`flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900/50 text-[12px] font-black tabular-nums ${gameState.currentPlayer !== (isFlipped ? 'P1' : 'P2') ? 'text-slate-500' : 'text-rose-400 ring-1 ring-rose-500/20'}`}>
               <Timer size={12} /> {formatTime(ch.playerTimes[isFlipped ? 'P1' : 'P2'])}
             </div>
           )}
        </div>

        <div className="relative p-2 bg-slate-950 rounded-2xl shadow-[0_0_50px_rgba(0,0,0,0.5)] border-4 border-slate-800">
          <div className="absolute left-[-24px] top-2 bottom-2 flex flex-col justify-around py-2">
            {(isFlipped ? [...ranks].reverse() : ranks).map(rank => (
              <span key={rank} className="text-[10px] font-black text-slate-500 w-4 text-center">{rank}</span>
            ))}
          </div>

          <div className="grid grid-cols-8">
            {Array.from({ length: 8 }).map((_, vr) => {
              const r = isFlipped ? 7 - vr : vr;
              return Array.from({ length: 8 }).map((_, vc) => {
                const c = isFlipped ? 7 - vc : vc;
                const piece = ch.board[r][c];
                const isS = selected?.r === r && selected?.c === c;
                const isLegalMove = selected && getChessLegalMoves(ch.board, selected.r, selected.c).some(m => m.r === r && m.c === c);
                const isTake = isLegalMove && piece !== null;
                const isLast = gameState.lastMove?.type === 'chess' && ((gameState.lastMove.fromR === r && gameState.lastMove.fromC === c) || (gameState.lastMove.toR === r && gameState.lastMove.toC === c));
                const isLightSquare = (r + c) % 2 === 0;
                const pieceColorClass = piece?.player === 'P1' ? 'text-indigo-400' : 'text-rose-400';
                
                return (
                  <button key={`${r}-${c}`} onClick={() => handleClick(r, c)} className={`w-10 h-10 md:w-14 md:h-14 flex items-center justify-center text-3xl md:text-5xl transition-all relative ${isLightSquare ? 'bg-slate-800' : 'bg-slate-900'} ${isLast ? 'after:absolute after:inset-0 after:bg-indigo-500/20' : ''} ${isS ? 'bg-indigo-600/40 ring-2 ring-inset ring-indigo-400' : ''} ${isTake ? 'animate-target-glow ring-2 ring-inset ring-rose-500/50' : ''} ${ch.check === piece?.player && piece?.type === 'k' ? 'bg-rose-900 ring-4 ring-inset ring-rose-500 animate-shake' : ''} hover:brightness-125`}>
                    {piece && (
                      <span className={`drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)] select-none animate-pop font-serif ${pieceColorClass} z-10`}>
                        {CHESS_ICONS[`${piece.player === 'P1' ? 'w' : 'b'}${piece.type}`]}
                      </span>
                    )}
                    {isLegalMove && !piece && <div className="w-3 h-3 rounded-full bg-white/10" />}
                  </button>
                );
              });
            })}
          </div>

          <div className="absolute bottom-[-24px] left-2 right-2 flex justify-around px-2">
            {(isFlipped ? [...files].reverse() : files).map(file => (
              <span key={file} className="text-[10px] font-black text-slate-500 w-10 md:w-14 text-center uppercase tracking-widest">{file}</span>
            ))}
          </div>
        </div>

        <div className="flex justify-between w-full mt-10 px-2">
           <div className="flex items-center gap-2">
              <div className={`w-3 h-3 rounded-full ${PLAYER_CONFIGS[isFlipped ? 'P2' : 'P1'].color}`} />
              <span className="text-[10px] font-black uppercase tracking-tighter text-slate-200">
                {gameState.playerNames[isFlipped ? 'P2' : 'P1']} {myPlayerId === (isFlipped ? 'P2' : 'P1') && "(YOU)"}
              </span>
           </div>
           {ch.timerEnabled && (
             <div className={`flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900/50 text-[14px] font-black tabular-nums ${gameState.currentPlayer !== (isFlipped ? 'P2' : 'P1') ? 'text-slate-500' : 'text-indigo-400 ring-2 ring-indigo-500/30 bg-slate-800'}`}>
               <Timer size={14} /> {formatTime(ch.playerTimes[isFlipped ? 'P2' : 'P1'])}
             </div>
           )}
        </div>
      </div>

      <div className="w-full lg:w-48 flex flex-col gap-4">
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 flex flex-col h-[300px] lg:h-[400px] shadow-xl">
          <div className="flex items-center gap-2 mb-4 border-b border-slate-800 pb-2">
            <h3 className="text-[10px] font-black uppercase text-slate-400 tracking-widest">History</h3>
          </div>
          <div className="flex-1 overflow-y-auto no-scrollbar space-y-2 pr-2">
            {ch.moveHistory.map((move, i) => (
              <div key={i} className="flex items-center gap-3 group">
                <span className="text-[8px] font-black text-slate-600 w-4">{i + 1}.</span>
                <div className={`flex-1 py-1.5 px-3 rounded-lg text-[10px] font-bold border ${i % 2 === 0 ? 'bg-indigo-500/10 border-indigo-500/20 text-indigo-300' : 'bg-rose-500/10 border-rose-500/20 text-rose-300'}`}>
                  {move}
                </div>
              </div>
            )).reverse()}
          </div>
        </div>
      </div>
    </div>
  );
};
export default Chess;