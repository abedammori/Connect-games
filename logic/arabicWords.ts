import { Player, ArabicWordsState } from "../types";

export const ARABIC_ALPHABET = "أبتثجحخدذرزسشصضطظعغفقكلمنهوي";

export const setupArabicWords = (players: Player[]): { arabicWords: ArabicWordsState } => {
  const isReady: Record<Player, boolean> = {};
  players.forEach(p => isReady[p] = false);
  return {
    arabicWords: {
      currentLetter: ARABIC_ALPHABET[Math.floor(Math.random() * ARABIC_ALPHABET.length)],
      round: 1,
      isRoundActive: false,
      isReady,
      isValidating: false,
      whoStopped: null,
      answers: {},
      validations: {},
      history: []
    }
  };
};
