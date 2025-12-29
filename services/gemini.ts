
import { GoogleGenAI, Type } from "@google/genai";
import { GameState, ArabicAnswers, ValidationResult } from "../types";

export const getGeminiStrategyTip = async (gameState: GameState) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  let boardDesc = "";
  if (gameState.type === 'DOTS_AND_BOXES') {
    boardDesc = `Dots & Boxes state: ${JSON.stringify(gameState.dotsAndBoxes)}`;
  } else if (gameState.type === 'CONNECT4') {
    boardDesc = `Connect 4 board: ${JSON.stringify(gameState.connect4?.board)}`;
  } else if (gameState.type === 'WORD_CLASH') {
    boardDesc = `Word Clash 5x5 Grid: ${JSON.stringify(gameState.wordClash?.grid)}. Owners: ${JSON.stringify(gameState.wordClash?.owners)}`;
  }

  const prompt = `Game: ${gameState.type}. Current Player: ${gameState.playerNames[gameState.currentPlayer]}. State: ${boardDesc}. Provide a 1-sentence quick strategy tip.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: { 
        temperature: 0.5,
        thinkingConfig: { thinkingBudget: 0 }
      }
    });
    return response.text || "Play strategically!";
  } catch (error) {
    return "Focus on board control and blocking your opponent!";
  }
};

export const validateArabicAnswers = async (letter: string, answers: ArabicAnswers): Promise<ValidationResult> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const prompt = `Validate Arabic words starting with "${letter}": Name: "${answers.name}", Animal: "${answers.animal}", Plant: "${answers.plant}", Object: "${answers.object}", Country: "${answers.country}". Return JSON boolean results.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        thinkingConfig: { thinkingBudget: 0 },
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.BOOLEAN },
            animal: { type: Type.BOOLEAN },
            plant: { type: Type.BOOLEAN },
            object: { type: Type.BOOLEAN },
            country: { type: Type.BOOLEAN },
          },
          required: ["name", "animal", "plant", "object", "country"]
        }
      }
    });

    const result = JSON.parse(response.text?.trim() || "{}");
    return {
      name: !!result.name,
      animal: !!result.animal,
      plant: !!result.plant,
      object: !!result.object,
      country: !!result.country,
    };
  } catch (error) {
    const check = (w: string) => w.trim().startsWith(letter);
    return {
      name: check(answers.name),
      animal: check(answers.animal),
      plant: check(answers.plant),
      object: check(answers.object),
      country: check(answers.country),
    };
  }
};

export const generateWordClashGrid = async (): Promise<string[][]> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const prompt = `Generate a 5x5 grid of random capital letters optimized for English word density. Return JSON 2D array.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: { 
        responseMimeType: "application/json",
        thinkingConfig: { thinkingBudget: 0 },
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.ARRAY,
            items: { type: Type.STRING }
          }
        }
      }
    });
    const grid = JSON.parse(response.text?.trim() || "[]");
    if (Array.isArray(grid) && grid.length === 5) return grid;
    throw new Error();
  } catch (error) {
    const DENSE_ALPHABET = "AAAAAAAAAEEEEEEEEEEEEIIIIIIIIIOOOOOOOOUUUUBCDFGHJKLMNPQRSTVWXYZRRRRRSSSSSSTTTTTTLLLLLDDDNNN";
    return Array(5).fill(null).map(() => Array(5).fill(null).map(() => DENSE_ALPHABET[Math.floor(Math.random() * DENSE_ALPHABET.length)]));
  }
};

export const validateWordWithAI = async (word: string): Promise<boolean> => {
  if (word.length < 3) return false;
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const prompt = `Is "${word.toLowerCase()}" a real English word? true/false.`;
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: { 
        temperature: 0,
        thinkingConfig: { thinkingBudget: 0 }
      }
    });
    return response.text?.toLowerCase().includes("true") ?? false;
  } catch (error) {
    return true; 
  }
};
