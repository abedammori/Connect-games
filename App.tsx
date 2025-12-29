
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { GameState, Player, PLAYER_CONFIGS, GameRole, GameType } from './types';
import { createInitialState } from './utils/gameLogic';
import { getGeminiStrategyTip, generateWordClashGrid } from './services/gemini';
import { playSound } from './utils/audio';
import { Peer, DataConnection } from 'peerjs';
import {
  RotateCcw, Sparkles, Share2, ChevronDown, Gamepad2, Loader2, Clock, Wifi, WifiOff, User, Copy, Check, PartyPopper, Lock, Users2, UserPlus, UserMinus, XCircle, ChevronRight
} from 'lucide-react';

// Modular Games
import DotsAndBoxes from './components/games/DotsAndBoxes';
import Connect4 from './components/games/Connect4';
import WordClash from './components/games/WordClash';
import ArabicWords from './components/games/ArabicWords';
import AtomicReaction from './components/games/AtomicReaction';
import Chess from './components/games/Chess';
import Checkers from './components/games/Checkers';

const TURN_TIME_LIMIT = 60;
const MULTIPLAYER_SUPPORTED_GAMES: GameType[] = ['DOTS_AND_BOXES', 'ARABIC_WORDS', 'ATOMIC_REACTION'];

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>(createInitialState('DOTS_AND_BOXES', ['P1', 'P2']));
  const [timeLeft, setTimeLeft] = useState(TURN_TIME_LIMIT);
  const [tip, setTip] = useState<string | null>(null);
  const [isAskingGemini, setIsAskingGemini] = useState(false);
  const [isGeneratingGrid, setIsGeneratingGrid] = useState(false);
  const [isSelectorOpen, setIsSelectorOpen] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [isNameModalOpen, setIsNameModalOpen] = useState(true);
  const [tempName, setTempName] = useState('');
  const [copied, setCopied] = useState(false);
  const [role, setRole] = useState<GameRole>('SOLO');
  const [peerId, setPeerId] = useState<string | null>(null);
  const [myPlayerId, setMyPlayerId] = useState<Player>('P1');
  
  const [onlinePlayers, setOnlinePlayers] = useState<Record<Player, boolean>>({ P1: true });
  const [connectionStatus, setConnectionStatus] = useState<'IDLE' | 'CONNECTING' | 'CONNECTED' | 'DISCONNECTED'>('IDLE');
  
  const peerRef = useRef<Peer | null>(null);
  const connsRef = useRef<Record<Player, DataConnection>>({} as any);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const isLocalMode = useMemo(() => connectionStatus !== 'CONNECTED' && role !== 'GUEST', [connectionStatus, role]);

  const broadcastStateChange = useCallback((nextState: GameState, type: any = 'MOVE') => {
    (Object.values(connsRef.current) as DataConnection[]).forEach(c => {
      if (c && c.open) {
        c.send({ type, state: nextState, playerId: myPlayerId });
      }
    });
  }, [myPlayerId]);

  const setupConnection = useCallback((c: DataConnection, assignedId?: Player) => {
    c.on('open', () => {
      setConnectionStatus('CONNECTED'); 
      playSound('TURN');
      
      if (role === 'HOST') {
        setGameState(prev => {
          const connectedSlots = Object.keys(connsRef.current) as Player[];
          
          let guestId: Player = assignedId || 'P2';
          if (!assignedId) {
            if (!connectedSlots.includes('P2')) guestId = 'P2';
            else if (!connectedSlots.includes('P3')) guestId = 'P3';
            else if (!connectedSlots.includes('P4')) guestId = 'P4';
            else guestId = 'P2';
          }

          connsRef.current[guestId] = c;
          setOnlinePlayers(prevOnline => ({ ...prevOnline, [guestId]: true }));

          const nextPlayers = ['P1', ...Object.keys(connsRef.current)].sort() as Player[];
          
          const nextState = { 
            ...prev, 
            players: nextPlayers,
            playerNames: { 
              ...prev.playerNames, 
              [guestId]: prev.playerNames[guestId] && !prev.playerNames[guestId].startsWith('Player')
                ? prev.playerNames[guestId] 
                : `Guest ${guestId.slice(1)}` 
            }
          };

          c.send({ type: 'ASSIGN_ID', id: guestId, state: nextState });
          setTimeout(() => broadcastStateChange(nextState, 'SYNC_STATE'), 100);
          return nextState;
        });
      }
    });

    c.on('data', (data: any) => {
      if (data.type === 'ASSIGN_ID') { 
        setMyPlayerId(data.id); 
        setGameState(data.state); 
        const newOnline: Record<Player, boolean> = { P1: true };
        data.state.players.forEach((p: Player) => newOnline[p] = true);
        setOnlinePlayers(newOnline);
        setIsNameModalOpen(true); 
        playSound('SUCCESS'); 
      } else if (['SYNC_STATE', 'MOVE', 'UPDATE_NAME', 'RESET', 'REQUEST_STOP', 'SUBMIT_ARABIC_ANSWERS'].includes(data.type)) {
        setGameState(data.state);
        if (role === 'GUEST') {
          setOnlinePlayers(prev => {
            const next = { ...prev };
            data.state.players.forEach((p: Player) => next[p] = true);
            return next;
          });
        }
        if (data.type === 'MOVE') { 
          playSound('CLICK'); 
          if (data.state.isFinished) playSound('WIN'); 
        }
        if (data.type === 'RESET') { 
          playSound('TURN'); 
          setTip(null); 
        }
      }
    });

    c.on('close', () => {
      const disconnectedId = (Object.keys(connsRef.current) as Player[]).find(key => connsRef.current[key]?.peer === c.peer);
      if (disconnectedId) {
        setOnlinePlayers(prev => ({ ...prev, [disconnectedId]: false }));
        delete connsRef.current[disconnectedId];
      }
      
      if (Object.keys(connsRef.current).length === 0 && role === 'GUEST') {
        setConnectionStatus('DISCONNECTED');
      }
    });

    c.on('error', () => {
      setConnectionStatus('DISCONNECTED');
    });
  }, [role, broadcastStateChange]);

  useEffect(() => {
    const peer = new Peer(); 
    peerRef.current = peer;
    peer.on('open', (id) => { 
      setPeerId(id); 
      const hostId = new URLSearchParams(window.location.search).get('host'); 
      if (hostId) { 
        setRole('GUEST'); 
        setConnectionStatus('CONNECTING'); 
        const newConn = peer.connect(hostId); 
        setupConnection(newConn); 
      } else { 
        setRole('HOST'); 
        setMyPlayerId('P1'); 
        setOnlinePlayers({ P1: true });
      } 
    });
    peer.on('connection', (newConn) => { 
      setupConnection(newConn); 
      setConnectionStatus('CONNECTED'); 
    });
    return () => peer.destroy();
  }, [setupConnection]);

  // Game Logic Clock - Manages both general turn timer and game-specific clocks (like Chess)
  useEffect(() => {
    if (gameState.isFinished) return;
    if (timerRef.current) clearInterval(timerRef.current);
    
    setTimeLeft(TURN_TIME_LIMIT);
    
    timerRef.current = setInterval(() => {
      // 1. Generic turn UI countdown (Pass-and-play logic)
      setTimeLeft(prev => {
        if (prev <= 1) return TURN_TIME_LIMIT;
        return prev - 1;
      });

      // 2. Chess specific countdown logic
      if (gameState.type === 'CHESS' && gameState.chess?.timerEnabled) {
        // To prevent multiple clients from decrementing the same timer,
        // only the HOST (in multiplayer) or SOLO user (in pass & play) manages the master clock.
        if (role === 'HOST' || role === 'SOLO') {
          setGameState(prev => {
            if (!prev.chess || prev.isFinished) return prev;
            
            // Fix: Timer should only start after the 1st move
            if (prev.chess.moveHistory.length === 0) return prev;

            const pId = prev.currentPlayer;
            const newTime = prev.chess.playerTimes[pId] - 1;
            
            if (newTime <= 0) {
              const finishedState = {
                ...prev,
                isFinished: true,
                chess: {
                  ...prev.chess,
                  playerTimes: { ...prev.chess.playerTimes, [pId]: 0 },
                  timeOutPlayer: pId
                }
              };
              broadcastStateChange(finishedState, 'SYNC_STATE');
              playSound('ERROR');
              return finishedState;
            }

            const nextState = {
              ...prev,
              chess: {
                ...prev.chess,
                playerTimes: { ...prev.chess.playerTimes, [pId]: newTime }
              }
            };
            
            // Sync current clock state to guests
            broadcastStateChange(nextState, 'SYNC_STATE');
            return nextState;
          });
        }
      }
    }, 1000);

    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [gameState.currentPlayer, gameState.isFinished, gameState.type, role, broadcastStateChange]);

  const onMove = (next: GameState, type: any = 'MOVE') => { 
    setGameState(next); 
    broadcastStateChange(next, type); 
  };

  const submitName = () => {
    if (!tempName.trim()) return;
    const nextState = {
      ...gameState,
      playerNames: { ...gameState.playerNames, [myPlayerId]: tempName.trim() }
    };
    setGameState(nextState);
    broadcastStateChange(nextState, 'UPDATE_NAME');
    setIsNameModalOpen(false);
    playSound('SUCCESS');
  };

  const copyLink = () => {
    const url = new URL(window.location.href);
    url.searchParams.set('host', peerId!);
    navigator.clipboard.writeText(url.toString());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    playSound('CLICK');
  };

  const handleAddPlayer = () => {
    if (gameState.players.length >= 4) return;
    const nextPlayers = [...gameState.players, `P${gameState.players.length + 1}`];
    const next = createInitialState(gameState.type, nextPlayers);
    onMove(next, 'RESET');
    playSound('SUCCESS');
  };

  const handleRemovePlayer = (idToRemove?: Player) => {
    if (gameState.players.length <= 2) return;
    const targetId = idToRemove || gameState.players[gameState.players.length - 1];
    const nextPlayers = gameState.players.filter(p => p !== targetId);
    
    const nextState = {
      ...gameState,
      players: nextPlayers,
      currentPlayer: nextPlayers.includes(gameState.currentPlayer) ? gameState.currentPlayer : nextPlayers[0]
    };
    
    onMove(nextState, 'SYNC_STATE');
    playSound('TURN');
  };

  const renderGame = () => {
    const props = { gameState, myPlayerId, isLocalMode, onMove, broadcastStateChange };
    switch (gameState.type) {
      case 'DOTS_AND_BOXES': return <DotsAndBoxes {...props} />;
      case 'CONNECT4': return <Connect4 {...props} />;
      case 'WORD_CLASH': return <WordClash {...props} />;
      case 'ARABIC_WORDS': return <ArabicWords {...props} />;
      case 'ATOMIC_REACTION': return <AtomicReaction {...props} />;
      case 'CHESS': return <Chess {...props} />;
      case 'CHECKERS': return <Checkers {...props} />;
      default: return null;
    }
  };

  const isMultiplayerAllowed = (type: GameType) => {
    return MULTIPLAYER_SUPPORTED_GAMES.includes(type) || gameState.players.length === 2;
  };

  const config = PLAYER_CONFIGS[myPlayerId] || PLAYER_CONFIGS.P1;

  return (
    <div className="min-h-screen flex flex-col items-center p-4 md:p-8 bg-slate-950 text-slate-100">
      {/* Name Entry Modal */}
      {isNameModalOpen && (
        <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-md z-[200] flex items-center justify-center p-6 animate-in fade-in">
          <div className="bg-slate-900 border border-slate-800 p-8 md:p-12 rounded-[3rem] max-w-lg w-full shadow-2xl animate-in zoom-in-95 duration-300">
            <div className={`w-16 h-16 rounded-3xl ${config.color} mb-6 flex items-center justify-center shadow-2xl`}>
              <User size={32} className="text-white" />
            </div>
            <h2 className="text-4xl font-black mb-2 uppercase text-white tracking-tighter">Enter the Arena</h2>
            <p className="text-slate-400 text-[10px] font-black uppercase tracking-[0.2em] mb-8">What should your opponents call you?</p>
            
            <div className="space-y-6">
              <div className="relative">
                <input 
                  type="text" 
                  autoFocus
                  maxLength={15}
                  value={tempName}
                  onChange={(e) => setTempName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && submitName()}
                  placeholder="Your nickname..."
                  className={`w-full bg-slate-950 border-2 ${config.borderColor} rounded-2xl px-6 py-5 text-xl font-bold text-white outline-none focus:ring-4 focus:ring-indigo-500/20 transition-all`}
                />
              </div>
              <button 
                onClick={submitName}
                disabled={!tempName.trim()}
                className={`w-full py-5 ${config.color} hover:brightness-110 disabled:opacity-50 disabled:grayscale rounded-2xl font-black uppercase text-sm tracking-widest flex items-center justify-center gap-3 transition-all active:scale-95 shadow-xl shadow-indigo-500/10`}
              >
                Start Playing <ChevronRight size={18} />
              </button>
            </div>
          </div>
        </div>
      )}

      <header className="w-full max-w-5xl flex flex-wrap justify-between items-center gap-4 mb-8">
        <div className="flex items-center gap-4">
          <div className="relative">
            <button 
              onClick={() => role !== 'GUEST' && setIsSelectorOpen(!isSelectorOpen)} 
              className={`flex items-center gap-3 bg-slate-900 px-4 py-2.5 rounded-2xl border border-slate-800 hover:border-indigo-500/50 transition-all ${role === 'GUEST' ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <Gamepad2 className="w-5 h-5 text-indigo-400" />
              <span className="font-black text-xs uppercase tracking-widest">{gameState.type.replace(/_/g, ' ')}</span>
              <ChevronDown className={`w-4 h-4 transition-transform ${isSelectorOpen ? 'rotate-180' : ''}`} />
            </button>
            {isSelectorOpen && (
              <div className="absolute top-full left-0 mt-2 w-64 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-2">
                {(['DOTS_AND_BOXES', 'CONNECT4', 'WORD_CLASH', 'ARABIC_WORDS', 'ATOMIC_REACTION', 'CHESS', 'CHECKERS'] as GameType[]).map(t => {
                  const allowed = isMultiplayerAllowed(t);
                  return (
                    <button 
                      key={t} 
                      disabled={!allowed}
                      onClick={async () => {
                        let next = createInitialState(t, gameState.players);
                        if (t === 'WORD_CLASH') { 
                          setIsGeneratingGrid(true); 
                          next.wordClash!.grid = await generateWordClashGrid(); 
                          setIsGeneratingGrid(false); 
                        }
                        setGameState(next); 
                        broadcastStateChange(next, 'RESET'); 
                        setIsSelectorOpen(false);
                      }} 
                      className={`w-full px-5 py-4 text-left text-[10px] font-black uppercase flex justify-between border-b border-slate-800/50 last:border-0 transition-all ${allowed ? 'hover:bg-indigo-500/10 text-slate-300' : 'opacity-30 grayscale cursor-not-allowed text-slate-600'}`}
                    >
                      <span className="flex items-center gap-2">
                        {t.replace(/_/g, ' ')}
                        {!allowed && <Lock size={10} />}
                      </span>
                      {MULTIPLAYER_SUPPORTED_GAMES.includes(t) ? <Users2 size={12} className="text-slate-500" /> : <User size={12} className="text-slate-500" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
          <div className="hidden sm:flex flex-col">
            <h1 className="text-lg font-black bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-rose-400 uppercase tracking-tight">Dots & Boxes Connect</h1>
            <div className="flex items-center gap-2 text-[8px] font-black uppercase tracking-widest text-slate-500">
              {isLocalMode ? <span className="text-amber-400 flex items-center gap-1"><User size={10}/> PASS & PLAY</span> : <span className="text-green-400 flex items-center gap-1"><Wifi size={10}/> ONLINE</span>}
            </div>
          </div>
        </div>

        <div className="flex gap-3">
          {(role === 'HOST' || isLocalMode) && (
            <button 
              onClick={() => setIsShareModalOpen(true)} 
              className="bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-2.5 rounded-2xl border border-indigo-400 shadow-xl font-black text-xs uppercase flex items-center gap-2 transition-all active:scale-95"
            >
              <Share2 size={16}/> {isLocalMode ? 'Play Online' : 'Invite Friends'}
            </button>
          )}
          <button 
            onClick={() => {
              const next = createInitialState(gameState.type, gameState.players);
              setGameState(next);
              broadcastStateChange(next, 'RESET');
            }} 
            className="bg-slate-900 text-slate-300 px-4 py-2.5 rounded-2xl border border-slate-800 hover:bg-slate-800 transition-all"
            title="Reset Game"
          >
            <RotateCcw size={16}/>
          </button>
        </div>
      </header>

      {isShareModalOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-[100] flex items-center justify-center p-6 animate-in fade-in">
          <div className="bg-slate-900 border border-slate-800 p-8 rounded-[2.5rem] max-w-md w-full shadow-2xl animate-in zoom-in-95">
            <h2 className="text-2xl font-black mb-2 uppercase text-white">Lobby Management</h2>
            <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mb-6">Support for up to 4 players online.</p>
            <div className="flex flex-col gap-4">
              <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 font-mono text-[10px] break-all text-indigo-300 select-all">
                {window.location.origin}/?host={peerId}
              </div>
              <button 
                onClick={copyLink} 
                className="w-full py-4 bg-indigo-600 rounded-2xl font-black uppercase text-sm flex items-center justify-center gap-2 transition-all active:scale-95"
              >
                {copied ? <><Check size={18}/> Copied!</> : <><Copy size={18}/> Copy Invite Link</>}
              </button>
              <button 
                onClick={() => setIsShareModalOpen(false)} 
                className="w-full py-4 bg-slate-800 text-slate-400 rounded-2xl font-black uppercase text-sm"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <main className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-4 gap-8 flex-1">
        <aside className="flex flex-col gap-4">
          <div className="flex items-center justify-between px-2 mb-2">
            <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Active Players</span>
            {isLocalMode && (
              <div className="flex gap-2">
                <button 
                  onClick={() => handleRemovePlayer()} 
                  disabled={gameState.players.length <= 2}
                  className={`p-1.5 rounded-lg border border-slate-800 transition-all ${gameState.players.length <= 2 ? 'opacity-20 grayscale cursor-not-allowed' : 'bg-slate-900 hover:bg-rose-500/10 hover:border-rose-500/30 text-rose-400'}`}
                >
                  <UserMinus size={14} />
                </button>
                <button 
                  onClick={handleAddPlayer} 
                  disabled={gameState.players.length >= 4}
                  className={`p-1.5 rounded-lg border border-slate-800 transition-all ${gameState.players.length >= 4 ? 'opacity-20 grayscale cursor-not-allowed' : 'bg-slate-900 hover:bg-indigo-500/10 hover:border-indigo-500/30 text-indigo-400'}`}
                >
                  <UserPlus size={14} />
                </button>
              </div>
            )}
          </div>
          
          <div className="flex flex-col gap-3">
            {gameState.players.map(id => {
              const isCurrent = gameState.currentPlayer === id;
              const isOnline = onlinePlayers[id] || isLocalMode;
              const pConfig = PLAYER_CONFIGS[id] || PLAYER_CONFIGS.P1;
              return (
                <div 
                  key={id} 
                  className={`p-4 rounded-2xl border-2 transition-all relative overflow-hidden ${isCurrent ? `${pConfig.borderColor} ${pConfig.color}/10 scale-105 shadow-2xl z-10` : 'border-slate-900 bg-slate-900/40'} ${!isOnline ? 'opacity-40 grayscale-[0.5]' : ''}`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${isOnline ? 'bg-green-500' : 'bg-rose-500 animate-pulse'}`} />
                      <span className={`text-[9px] font-black uppercase tracking-[0.2em] ${isCurrent ? pConfig.textColor : 'text-slate-500'}`}>
                        {gameState.playerNames[id]} {myPlayerId === id && !isLocalMode && "(YOU)"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {isCurrent && !gameState.isFinished && (
                        <div className="flex items-center gap-1.5 px-2 py-0.5 bg-slate-800 rounded-full text-[9px] font-black text-indigo-400">
                          <Clock size={8} /> {timeLeft}s
                        </div>
                      )}
                      {role === 'HOST' && !isLocalMode && id !== 'P1' && !isOnline && (
                        <button 
                          onClick={() => handleRemovePlayer(id)}
                          className="p-1 hover:text-rose-500 transition-colors"
                          title="Remove disconnected player"
                        >
                          <XCircle size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="flex items-end justify-between">
                    <div className="text-3xl font-black text-white leading-none tabular-nums">{gameState.scores[id] || 0}</div>
                    {!isOnline && (
                       <span className="text-[8px] font-black text-rose-400 uppercase tracking-tighter">Disconnected</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-4 p-6 rounded-3xl border border-slate-800 bg-slate-900/50">
            <button 
              onClick={async () => { playSound('CLICK'); setIsAskingGemini(true); setTip(await getGeminiStrategyTip(gameState)); setIsAskingGemini(false); }} 
              className="w-full py-3.5 bg-indigo-600/10 hover:bg-indigo-600/20 text-indigo-400 border border-indigo-500/20 rounded-2xl text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all"
            >
              {isAskingGemini ? <Loader2 className="w-3 h-3 animate-spin" /> : <><Sparkles size={14}/> Get Strategy Tip</>}
            </button>
            <p className="text-[11px] text-slate-400 mt-4 italic leading-relaxed text-center font-medium">
              {tip || "Need help? Ask Gemini for advice."}
            </p>
          </div>
        </aside>

        <section className="lg:col-span-3 flex flex-col items-center justify-center">
          <div className="relative p-6 md:p-12 bg-slate-900/40 rounded-[3rem] border border-slate-800/50 shadow-inner min-h-[500px] flex items-center justify-center w-full">
            {isGeneratingGrid ? (
              <div className="flex flex-col items-center gap-4">
                <Loader2 className="w-12 h-12 text-indigo-500 animate-spin" />
                <span className="text-[10px] font-black uppercase text-indigo-400 animate-pulse">Forging Grid...</span>
              </div>
            ) : renderGame()}
            
            {gameState.isFinished && (
              <div className="absolute inset-0 bg-slate-950/95 backdrop-blur-2xl rounded-[3rem] flex flex-col items-center justify-center p-12 z-[60] animate-in zoom-in fade-in duration-500">
                <PartyPopper className="w-32 h-32 text-amber-400 mb-8 animate-bounce" />
                <h2 className="text-5xl md:text-7xl font-black mb-8 uppercase text-white tracking-tighter text-center">
                  {gameState.isFinished && Object.values(gameState.scores).every(v => v === Object.values(gameState.scores)[0]) ? "Tied Game!" : `${gameState.playerNames[gameState.currentPlayer]} Wins!`}
                </h2>
                <button 
                  onClick={() => {
                    const next = createInitialState(gameState.type, gameState.players);
                    setGameState(next);
                    broadcastStateChange(next, 'RESET');
                  }} 
                  className="px-20 py-8 bg-indigo-600 hover:bg-indigo-500 text-white rounded-[2.5rem] font-black text-2xl uppercase shadow-2xl transition-all active:scale-95 flex items-center gap-4"
                >
                  <RotateCcw size={32}/> Rematch
                </button>
              </div>
            )}
          </div>
        </section>
      </main>

      <footer className="mt-12 text-slate-800 text-[9px] font-black uppercase tracking-[1em] opacity-40">
        HUB • MULTIPLAYER V6.0 • UP TO 4 PLAYERS
      </footer>
    </div>
  );
};
export default App;
