import React, { useState, useMemo } from 'react';
import { GameComponentProps, PLAYER_CONFIGS } from '../../types';
import { playSound } from '../../utils/audio';
import { getAllCheckersLegalMoves, getCheckersLegalMovesForPiece, CheckersMove } from '../../logic/checkers';
import { Crown, AlertCircle, Settings, ShieldCheck, Zap, FastForward } from 'lucide-react';

const Checkers: React.FC<GameComponentProps> = ({ gameState, myPlayerId, isLocalMode, onMove }) => {
  const [selected, setSelected] = useState<{ r: number, c: number } | null>(null);
  const [isMultiJumping, setIsMultiJumping] = useState(false);
  const isMyTurn = isLocalMode || gameState.currentPlayer === myPlayerId;
  const isFlipped = !isLocalMode && myPlayerId === 'P2';
  const board = gameState.checkers!.board;
  const ch = gameState.checkers!;

  const legalMovesMap = useMemo(() => {
    return getAllCheckersLegalMoves(board, gameState.currentPlayer, ch.rules);
  }, [board, gameState.currentPlayer, ch.rules]);

  const anyCaptureMandatory = useMemo(() => {
    if (!ch.rules.mandatoryCaptures) return false;
    return (Object.values(legalMovesMap) as CheckersMove[][]).some(moves => moves.some(m => m.capture));
  }, [legalMovesMap, ch.rules.mandatoryCaptures]);

  const handleUpdateRules = (updates: Partial<typeof ch.rules>) => {
    if (ch.moveHistory.length > 0) return;
    onMove({
      ...gameState,
      checkers: { ...ch, rules: { ...ch.rules, ...updates } }
    }, 'SYNC_STATE');
  };

  const handleClick = (r: number, c: number) => {
    if (gameState.isFinished || !isMyTurn) return;
    const piece = board[r][c];

    if (isMultiJumping && selected && (selected.r !== r || selected.c !== c)) {
      const pieceMoves = getCheckersLegalMovesForPiece(board, selected.r, selected.c, true, ch.rules);
      const move = pieceMoves.find(m => m.r === r && m.c === c);
      if (move) performMove(selected.r, selected.c, move);
      else playSound('ERROR');
      return;
    }

    if (selected) {
      const moves = legalMovesMap[`${selected.r}-${selected.c}`] || [];
      const move = moves.find(m => m.r === r && m.c === c);
      if (move) { performMove(selected.r, selected.c, move); return; }
    }

    if (piece?.player === gameState.currentPlayer) {
      if (legalMovesMap[`${r}-${c}`]) { setSelected({ r, c }); playSound('CLICK'); }
      else playSound('ERROR');
    } else setSelected(null);
  };

  const performMove = (fromR: number, fromC: number, move: CheckersMove) => {
    const nextBoard = board.map(row => row.map(cell => cell ? { ...cell } : null));
    const movingPiece = { ...nextBoard[fromR][fromC]! };
    const nextScores = { ...gameState.scores };
    const opponent = gameState.players.find(p => p !== gameState.currentPlayer)!;
    nextBoard[fromR][fromC] = null;
    let justCrowned = false;
    if (movingPiece.player === 'P1' && move.r === 0 && movingPiece.type !== 'king') { movingPiece.type = 'king'; justCrowned = true; }
    if (movingPiece.player === 'P2' && move.r === 7 && movingPiece.type !== 'king') { movingPiece.type = 'king'; justCrowned = true; }
    nextBoard[move.r][move.c] = movingPiece;

    if (move.capture) {
      nextBoard[move.capture.r][move.capture.c] = null;
      nextScores[opponent] = (nextScores[opponent] as number) - 1;
      playSound('EXPLOSION');
      const furtherCaptures = justCrowned ? [] : getCheckersLegalMovesForPiece(nextBoard, move.r, move.c, true, ch.rules);
      if (furtherCaptures.length > 0) {
        setIsMultiJumping(true); setSelected({ r: move.r, c: move.c });
        onMove({ ...gameState, checkers: { ...ch, board: nextBoard }, scores: nextScores });
        return;
      }
    } else playSound('CLICK');

    const isFinished = nextScores[opponent] === 0;
    const nextPlayer = isFinished ? gameState.currentPlayer : gameState.players[(gameState.players.indexOf(gameState.currentPlayer) + 1) % gameState.players.length];
    if (isFinished) playSound('WIN');
    setIsMultiJumping(false); setSelected(null);
    onMove({
      ...gameState,
      checkers: { ...ch, board: nextBoard, moveHistory: [...ch.moveHistory, `${fromR},${fromC}->${move.r},${move.c}`] },
      scores: nextScores, currentPlayer: nextPlayer, isFinished
    });
  };

  return (
    <div className="flex flex-col items-center gap-6 animate-in fade-in slide-in-from-bottom-4 relative">
      {ch.moveHistory.length === 0 && !gameState.isFinished && (
        <div className="absolute top-[-80px] z-20 flex justify-center w-full">
          <div className="bg-slate-900/90 border border-slate-700 backdrop-blur-xl p-3 rounded-2xl shadow-2xl flex items-center gap-4">
            <button onClick={() => handleUpdateRules({ mandatoryCaptures: !ch.rules.mandatoryCaptures })} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[8px] font-black uppercase transition-all ${ch.rules.mandatoryCaptures ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-400'}`}>Mandatory</button>
            <button onClick={() => handleUpdateRules({ flyingKings: !ch.rules.flyingKings })} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[8px] font-black uppercase transition-all ${ch.rules.flyingKings ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-400'}`}>Flying Kings</button>
            <button onClick={() => handleUpdateRules({ backCaptures: !ch.rules.backCaptures })} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[8px] font-black uppercase transition-all ${ch.rules.backCaptures ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-400'}`}>Back Captures</button>
          </div>
        </div>
      )}

      {anyCaptureMandatory && !isMultiJumping && <div className="flex items-center gap-2 px-4 py-2 bg-amber-500/20 border border-amber-500/50 rounded-xl text-amber-400 text-[10px] font-black uppercase animate-pulse"><AlertCircle size={14} /> Capture is mandatory!</div>}
      
      <div className="relative p-2 bg-slate-950 rounded-2xl shadow-2xl border-4 border-slate-800">
        <div className="grid grid-cols-8">
          {Array.from({ length: 8 }).map((_, vr) => {
            const r = isFlipped ? 7 - vr : vr;
            return Array.from({ length: 8 }).map((_, vc) => {
              const c = isFlipped ? 7 - vc : vc;
              const piece = board[r][c], isDark = (r + c) % 2 !== 0, isS = selected?.r === r && selected?.c === c;
              let pieceMoves: CheckersMove[] = [];
              if (isMultiJumping && selected) pieceMoves = (selected.r === r && selected.c === c) ? [] : getCheckersLegalMovesForPiece(board, selected.r, selected.c, true, ch.rules);
              else if (selected) pieceMoves = legalMovesMap[`${selected.r}-${selected.c}`] || [];
              const move = pieceMoves.find(m => m.r === r && m.c === c);
              
              return (
                <button key={`${r}-${c}`} onClick={() => isDark && handleClick(r, c)} className={`w-10 h-10 md:w-14 md:h-14 flex items-center justify-center transition-all relative ${isDark ? 'bg-slate-900' : 'bg-slate-800'} ${isS ? 'bg-indigo-600/40 ring-2 ring-indigo-400 z-10' : ''}`}>
                  {piece && (
                    <div className={`w-8 h-8 md:w-11 md:h-11 rounded-full flex items-center justify-center animate-pop shadow-lg border-2 ${PLAYER_CONFIGS[piece.player].color} ${piece.player === 'P1' ? 'border-indigo-400' : 'border-rose-400'}`}>
                      {piece.type === 'king' && <Crown size={16} className="text-white fill-white" />}
                    </div>
                  )}
                  {move && !piece && <div className={`w-3 h-3 rounded-full ${move.capture ? 'bg-rose-500/50 animate-pulse ring-2 ring-rose-400' : 'bg-white/20'}`} />}
                </button>
              );
            });
          })}
        </div>
      </div>
    </div>
  );
};
export default Checkers;