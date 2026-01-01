
import { GoogleGenAI } from "@google/genai";
import { BudgetData } from "../types";

export const getSmartAdvice = async (data: BudgetData): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const prompt = `
你是一位超可愛、貼心的理財小助手 (SmartBudget Bot)。
這是使用者這個月的消費數據 (台幣)：
${JSON.stringify(data, null, 2)}

這份數據包含了使用者的支出、收入，以及他們為各個類別設定的預算目標 (goals)。
請根據這些數據，特別留意使用者是否超支 (超過目標)，並給予 3 個簡短的理財建議或鼓勵。

語氣要非常活潑、可愛，多用一點 emoji ✨。
請用條列式回應 (例如 1. 2. 3.)。
不要有 markdown 格式，直接給我文字就好。
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });
    return response.text || "哎呀！小助手剛才分心了，請再試一次喔！✨";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "糟糕！網路怪獸把我的建議吃掉了，請稍後再試試看！🍰";
  }
};
