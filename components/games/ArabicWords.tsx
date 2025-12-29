import React, { useState, useEffect } from 'react';
import { GameComponentProps, ArabicAnswers, PLAYER_CONFIGS } from '../../types';
import { playSound } from '../../utils/audio';
import { validateArabicAnswers } from '../../services/gemini';
import { setupArabicWords, ARABIC_ALPHABET } from '../../logic/arabicWords';
import { UserCheck, Cat, Leaf, Box, Flag, Play, X, Loader2, Trophy, Check } from 'lucide-react';

const ArabicWords: React.FC<GameComponentProps> = ({ gameState, myPlayerId, isLocalMode, onMove }) => {
  const [answers, setAnswers] = useState<ArabicAnswers>({ name: '', animal: '', plant: '', object: '', country: '' });
  const aw = gameState.arabicWords!;
  const isHost = !isLocalMode && myPlayerId === 'P1';

  const toggleReady = () => {
    const nextReady = { ...aw.isReady, [myPlayerId]: !aw.isReady[myPlayerId] };
    const allReady = gameState.players.every(p => nextReady[p]);
    if (allReady) playSound('SUCCESS'); else playSound('CLICK');
    onMove({ ...gameState, arabicWords: { ...aw, isReady: nextReady, isRoundActive: allReady, whoStopped: null } });
  };

  const stopRound = () => {
    if (!aw.isRoundActive) return;
    playSound('EXPLOSION');
    const nextA = { ...aw.answers, [myPlayerId]: answers };
    onMove({ ...gameState, arabicWords: { ...aw, answers: nextA, isRoundActive: false, whoStopped: myPlayerId } }, isLocalMode ? 'MOVE' : 'REQUEST_STOP');
  };

  useEffect(() => {
    if (aw.isValidating && isHost) {
      const validate = async () => {
        const results = await Promise.all(gameState.players.map(p => validateArabicAnswers(aw.currentLetter, aw.answers[p])));
        const validations: Record<string, any> = {};
        gameState.players.forEach((p, i) => validations[p] = results[i]);
        const rScores: Record<string, number> = {};
        gameState.players.forEach(p => {
          let s = 0; const v = validations[p], a = aw.answers[p];
          if (!v || !a) return;
          (['name','animal','plant','object','country'] as const).forEach(k => {
            if (v[k] && a[k]) {
              const myW = a[k].trim().toLowerCase();
              let shared = gameState.players.some(op => op !== p && (aw.answers[op]?.[k] || '').trim().toLowerCase() === myW);
              s += shared ? 5 : 10;
            }
          });
          rScores[p] = s;
        });
        const nScores = { ...gameState.scores }; gameState.players.forEach(p => nScores[p] = (nScores[p] as number || 0) + (rScores[p] || 0));
        onMove({ ...gameState, scores: nScores, arabicWords: { ...aw, validations, isValidating: false, isReady: gameState.players.reduce((acc, p) => ({ ...acc, [p]: false }), {}), history: [...aw.history, { letter: aw.currentLetter, roundAnswers: aw.answers, roundScores: rScores }] } });
        playSound('SUCCESS');
      };
      validate();
    }
  }, [aw.isValidating, isHost, gameState, onMove, aw]);

  const categories = [{ k: 'name', l: 'اسم', i: <UserCheck size={16}/> }, { k: 'animal', l: 'حيوان', i: <Cat size={16}/> }, { k: 'plant', l: 'نبات', i: <Leaf size={16}/> }, { k: 'object', l: 'جماد', i: <Box size={16}/> }, { k: 'country', l: 'بلاد', i: <Flag size={16}/> }] as const;

  return (
    <div className="flex flex-col gap-6 items-center w-full max-w-3xl text-right" dir="rtl">
      {!aw.isRoundActive && !aw.whoStopped && !aw.isValidating && !aw.history.length && (
        <div className="flex flex-col items-center gap-8 py-12 w-full">
          <h2 className="text-4xl font-black text-white">الجولة {aw.round}</h2>
          <button onClick={toggleReady} className={`px-16 py-5 rounded-[2rem] font-black text-xl transition-all shadow-2xl flex items-center gap-4 ${aw.isReady[myPlayerId] ? 'bg-rose-600' : 'bg-indigo-600'}`}>{aw.isReady[myPlayerId] ? <><X size={24}/> إلغاء</> : <><Play size={24}/> جاهز</>}</button>
        </div>
      )}
      {aw.isRoundActive && (
        <div className="w-full space-y-8">
          <div className="flex items-center justify-center bg-indigo-600 rounded-3xl p-8 mb-4"><span className="text-8xl font-black text-white">{aw.currentLetter}</span></div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-950/50 p-8 rounded-[3rem]">
            {categories.map(c => (
              <div key={c.k} className="flex flex-col gap-2"><label className="text-[10px] font-black text-indigo-400 uppercase">{c.i} {c.l}</label><input type="text" value={answers[c.k]} onChange={(e) => setAnswers(p => ({ ...p, [c.k]: e.target.value }))} className="bg-slate-900 border-2 border-slate-800 rounded-2xl px-5 py-4 text-white font-bold outline-none" /></div>
            ))}
            <div className="md:col-span-2 flex justify-center mt-6"><button onClick={stopRound} className="px-16 py-5 bg-rose-600 rounded-[2rem] font-black text-xl shadow-2xl transition-all active:scale-95">انتهيت! (STOP)</button></div>
          </div>
        </div>
      )}
      {(aw.isValidating || (aw.whoStopped && !aw.isValidating && !aw.validations[myPlayerId])) && <div className="py-20 flex flex-col items-center gap-6"><Loader2 className="w-16 h-16 text-indigo-500 animate-spin" /><h3 className="text-2xl font-black text-white">يتم التحقق...</h3></div>}
      {!aw.isRoundActive && !aw.isValidating && aw.history.length > 0 && (
        <div className="w-full space-y-6">
          <div className="bg-indigo-600/10 border border-indigo-500/20 p-6 rounded-[2.5rem] flex items-center justify-between"><div className="flex items-center gap-4"><Trophy className="text-amber-400 w-12 h-12" /><h3 className="text-xl font-black text-white">نتائج الجولة: {aw.history[aw.history.length-1].letter}</h3></div>{isHost && <button onClick={() => onMove({...gameState, arabicWords: {...aw, round: aw.round+1, isRoundActive: false, isReady: gameState.players.reduce((acc,p)=>({...acc,[p]:false}),{}), whoStopped: null, answers: {}, validations: {}}})} className="px-8 py-3 bg-indigo-600 text-white rounded-xl font-black text-xs">الجولة التالية</button>}</div>
          <div className="overflow-x-auto bg-slate-900/80 rounded-[2.5rem] p-4"><table className="w-full text-right"><thead><tr><th className="p-5">الفئة</th>{gameState.players.map(p=><th key={p} className="p-5">{gameState.playerNames[p]}</th>)}</tr></thead><tbody>{categories.map(c=>{ const r=aw.history[aw.history.length-1]; return <tr key={c.k} className="border-t border-slate-800"><td className="p-5 font-black">{c.l}</td>{gameState.players.map(p=><td key={p} className="p-5">{r.roundAnswers[p]?.[c.k] || '---'} {aw.validations[p]?.[c.k] ? <Check className="inline text-green-500" size={14}/> : <X className="inline text-rose-500" size={14}/>}</td>)}</tr> })}</tbody></table></div>
        </div>
      )}
    </div>
  );
};
export default ArabicWords;