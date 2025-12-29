
export const playSound = (type: 'CLICK' | 'SUCCESS' | 'EXPLOSION' | 'ERROR' | 'WIN' | 'TURN') => {
  const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
  
  const playTone = (freq: number, duration: number, type: OscillatorType = 'sine', volume = 0.1) => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    
    gain.gain.setValueAtTime(volume, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);
    
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  };

  switch (type) {
    case 'CLICK':
      playTone(440, 0.1, 'sine', 0.05);
      break;
    case 'TURN':
      playTone(880, 0.05, 'sine', 0.03);
      break;
    case 'SUCCESS':
      playTone(523.25, 0.1, 'triangle', 0.1);
      setTimeout(() => playTone(659.25, 0.2, 'triangle', 0.1), 100);
      break;
    case 'EXPLOSION':
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(100, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(40, audioCtx.currentTime + 0.3);
      gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
      gain.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.3);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.3);
      break;
    case 'ERROR':
      playTone(110, 0.2, 'sawtooth', 0.1);
      break;
    case 'WIN':
      [523.25, 659.25, 783.99, 1046.50].forEach((f, i) => {
        setTimeout(() => playTone(f, 0.4, 'square', 0.05), i * 150);
      });
      break;
  }
};
