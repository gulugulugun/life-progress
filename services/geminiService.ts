import { GoogleGenAI } from "@google/genai";
import { LifeStats } from "../types";

const apiKey = process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

export const generateLifeReflection = async (name: string, stats: LifeStats): Promise<string> => {
  if (!apiKey) {
    console.warn("API Key is missing. Returning fallback message.");
    return "Time is the most valuable coin in your life. You and you alone will determine how that coin will be spent. Be careful lest you let other people spend it for you.";
  }

  const prompt = `
    The user's name is ${name}.
    They have lived ${stats.yearsPassed.toFixed(1)} years, which is ${stats.percentage.toFixed(2)}% of their estimated life.
    They have approximately ${stats.daysLeft.toLocaleString()} days left.
    
    Please generate a short, profound, and warm paragraph in Chinese (Simplified) offering life advice and motivation to cherish time.
    Use a philosophical but encouraging tone.
    Focus on the "Now".
    Do not be scary, but be impactful.
    Keep it under 100 words.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        temperature: 0.8,
      }
    });
    return response.text || "珍惜当下，每一刻都是独一无二的礼物。";
  } catch (error) {
    console.error("Error generating reflection:", error);
    return "时光荏苒，岁月如梭。每一个今天都是余生中最年轻的一天。";
  }
};