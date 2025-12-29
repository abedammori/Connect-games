import React, { useState } from 'react';
import { GameComponentProps, PLAYER_CONFIGS } from '../../types';
import { playSound } from '../../utils/audio';
import { validateWordWithAI } from '../../services/gemini';
import { isLetterLocked, isCellReachable } from '../../logic/wordClash';
import { Eraser, Send, Loader2, AlertCircle, Trophy, Lock, History } from 'lucide-react';

const WordClash: React.FC<GameComponentProps> = ({ gameState, myPlayerId, isLocalMode, onMove }) => {
  const [word, setWord] = useState<{r: number, c: number, char: string}[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isMyTurn = isLocalMode || gameState.currentPlayer === myPlayerId;
  const isFlipped = !isLocalMode && myPlayerId === 'P2';
  const wc = gameState.wordClash!;

  const handleCellClick = (r: number, c: number, isCapturable: boolean) => {
    if (gameState.isFinished || !isMyTurn) return;
    if (!isCapturable) { playSound('ERROR'); setError("Cell is locked or out of reach"); return; }
    playSound('CLICK');
    if (word.some(ch => ch.r === r && ch.c === c)) setWord(word.filter(ch => !(ch.r === r && ch.c === c)));
    else setWord([...word, { r, c, char: wc.grid[r][c] }]);
    setError(null);
  };

  const submit = async () => {
    const s = word.map(c => c.char).join('');
    if (s.length < 3) { setError("Min 3 letters"); return; }
    if (wc.usedWords.includes(s)) { setError("Used word"); return; }
    setLoading(true); 
    const valid = await validateWordWithAI(s); 
    setLoading(false);
    if (!valid) { setError(`"${s}" invalid`); return; }
    
    playSound('SUCCESS');
    const active = gameState.currentPlayer, opponent = gameState.players.find(p => p !== active) || active;
    const nextOwners = wc.owners.map(row => [...row]);
    let win = false;
    word.forEach(({ r, c }) => {
      if (!isLetterLocked(r, c, wc.owners)) {
        if (wc.owners[r][c] === opponent) nextOwners[r][c] = null; 
        else if (wc.owners[r][c] === null) { nextOwners[r][c] = active; if (r === (active === 'P1' ? 0 : 4)) win = true; }
      }
    });

    const finished = win || nextOwners.flat().every(o => o !== null);
    if (finished) playSound('WIN');
    onMove({ 
      ...gameState, 
      wordClash: { ...wc, owners: nextOwners, usedWords: [...wc.usedWords, s] }, 
      scores: { P1: nextOwners.flat().filter(o => o === 'P1').length, P2: nextOwners.flat().filter(o => o === 'P2').length }, 
      currentPlayer: finished ? active : opponent, isFinished: finished 
    });
    setWord([]); setError(null);
  };

  return (
    <div className="flex flex-col gap-8 items-center w-full max-w-2xl px-4">
      <div className="flex flex-col gap-4 w-full">
        <div className="flex items-center justify-between px-2">
          <div className="flex flex-col">
            <span className="text-3xl font-black text-white h-10 flex items-center">{word.map(c => c.char).join('')}{loading && <Loader2 className="animate-spin ml-3 text-indigo-500" size={20} />}</span>
          </div>
          <div className="flex gap-2">
            <button onClick={() => { setWord([]); setError(null); }} className="p-3 bg-slate-800 rounded-xl text-slate-400 transition-colors"><Eraser size={20}/></button>
            <button onClick={submit} disabled={word.length < 3 || loading} className={`px-8 py-3 rounded-2xl font-black text-xs uppercase transition-all ${word.length < 3 || loading ? 'bg-slate-800 text-slate-500' : 'bg-indigo-600 text-white'}`}>Forge</button>
          </div>
        </div>
        {error && <div className="text-rose-400 text-[10px] font-black uppercase animate-shake"><AlertCircle size={14} className="inline"/> {error}</div>}
      </div>

      <div className="grid grid-cols-5 gap-3 p-4 bg-slate-950/50 rounded-[2.5rem] relative">
        {Array.from({ length: 5 }).map((_, vr) => {
          const r = isFlipped ? 4 - vr : vr;
          return Array.from({ length: 5 }).map((_, vc) => {
            const c = isFlipped ? 4 - vc : vc;
            const owner = wc.owners[r][c], isS = word.some(cw => cw.r === r && cw.c === c);
            const isReachable = isCellReachable(r, c, gameState.currentPlayer, wc.owners), isLocked = isLetterLocked(r, c, wc.owners);
            const isCapturable = (owner === gameState.currentPlayer) || (isReachable && (!owner || !isLocked));
            const config = owner ? PLAYER_CONFIGS[owner] : null;
            return (
              <button key={`${r}-${c}`} onClick={() => handleCellClick(r, c, isCapturable)} className={`w-14 h-14 md:w-20 md:h-20 rounded-[1.2rem] flex flex-col items-center justify-center font-black text-xl transition-all relative ${owner ? `${config!.color} text-white shadow-lg` : (isCapturable ? 'bg-slate-800 text-slate-200' : 'bg-slate-900 text-slate-800')} ${!isCapturable ? 'opacity-20 grayscale' : ''} ${isS ? 'ring-4 ring-white z-10 scale-105' : ''}`}>
                {wc.grid[r][c]}
                {isLocked && <div className="absolute bottom-1 right-1 opacity-60"><Lock size={10} className="text-white" /></div>}
              </button>
            );
          });
        })}
      </div>
    </div>
  );
};
export default WordClash;