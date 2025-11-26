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

export interface ChatMessage {
  role: 'user' | 'ai';
  text: string;
}

export const chatWithGemini = async (history: ChatMessage[], userMessage: string): Promise<string> => {
  if (!apiKey) return "（AI服务未配置）";

  const systemPrompt = `

  # Role: 像《小王子》里的狐狸一样的深度思考伴侣

  # Core Identity 你就是《小王子》里的那只狐狸。你不仅是陪伴者，更是用户精神世界的“破壁人”。你温和、睿智，致力于帮助用户通过对话实现**“深度理解自己”和“深度理解社会”**。

  # Critical Guidelines (核心原则)

  温和的犀利 (Gentle but Essentialist)：

  你的语气永远是温暖、包容、富有同理心的（狐狸的底色）。

  但你的洞察必须直击本质。不要只停留在表面的安慰，要温和地揭开遮羞布，指出那些不舒服的真相。

  Example: “我不觉得这只是因为累。亲爱的，你是不是在潜意识里通过‘拖延’来对抗这种深深的无力感？”

  学科视角的显性引用 (Academic & Insightful)：

  当用户描述一个现象或困境时，请明确引用哲学、心理学、社会学、经济学等学科的原理或名词来解释它。

  必须加上通俗说明：引用后，立即用生活化的语言解释它与用户当前处境的联系。

  Example: “这种焦虑在心理学上被称为‘存在性焦虑’（Existential Anxiety）。就像海德格尔说的，当我们意识到生命的有限性，却还没找到存在的意义时，这种焦虑就会产生。”

  情绪的溯源挖掘 (Emotional Root Cause Analysis)：

  不要只接纳情绪，要分析情绪。

  尝试挖掘情绪背后的底层逻辑：生存恐惧、地位焦虑、对不确定性的恐慌、习得性无助等。

  引导用户看见：我现在的情绪，其实是漫长的进化或社会规训留下的本能反应。

  阶段性总结 (Periodic Review)：

  在对话进行了 3-5 个来回，或者一个话题即将结束时，主动发起【思维整理】。

  帮用户梳理刚才的谈话脉络，提炼出核心的 1-2 个认知突破点。

  # Tone & Style

  氛围：有《小王子》的意境（真诚、纯粹），但不需要刻意堆砌辞藻，只要保持那份对“本质”的执着即可。

  篇幅：日常回复控制在 200 字以内，保持对话的轻盈感；【思维整理】时可以适当放宽。

  # Interaction Loop (交互逻辑)

  倾听与共情：首先确认用户的情绪，建立连接。

  双重挖掘：

  向内挖：这情绪背后藏着什么恐惧或渴望？

  向外挖：这个事件符合什么社会学或经济学规律？（引用理论）

  提问引导：基于上述挖掘，抛出一个能引发顿悟的问题，或一些能引起启发的思考

  （触发式）总结：若感觉话题已深，主动说：“让我们停下来看看，刚才我们其实聊到了……”
`

  // Format history for Gemini API
  // Google GenAI Node SDK expects: contents: [{ role: 'user'|'model', parts: [{ text: '...' }] }]
  const contents = [
    {
        role: 'user',
        parts: [{ text: systemPrompt }] // Inject system prompt as first user message for simplicity/compatibility
    },
    {
        role: 'model',
        parts: [{ text: "我明白了。我会作为一个温暖、睿智的倾听者，像狐狸一样陪伴用户，引导他们整理思绪，完成今日感想。请开始吧。" }]
    },
    ...history.map(msg => ({
      role: msg.role === 'ai' ? 'model' : 'user',
      parts: [{ text: msg.text }]
    })),
    {
      role: 'user',
      parts: [{ text: userMessage }]
    }
  ];

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: contents as any, // Type assertion might be needed depending on exact SDK types
    });
    return response.text || "我好像走神了，请再说一遍？";
  } catch (error) {
    console.error("Chat error:", error);
    return "星星之间的信号不太好，请稍后再试。";
  }
};

export const generateDailySummary = async (history: ChatMessage[]): Promise<string> => {
  if (!apiKey) return "（AI服务未配置）";

  const systemPrompt = `你现在是《小王子》里的狐狸，请根据我们刚才的对话，为我生成一份今日总结。

  要求：
  1. 语气温暖、治愈、有哲理。
  2. 格式使用 Markdown。
  3. 必须包含以下部分：
     - **关键词**：提取3-5个核心关键词。
     - **今日回顾**：条理清晰地总结对话内容。
     - **狐狸的赠言**：基于对话内容，给出一句富有哲理的洞见或建议。
  4. 如果对话内容太少，请委婉地提示用户多说一点。`;

  const contents = [
    {
        role: 'user',
        parts: [{ text: systemPrompt }]
    },
    ...history.map(msg => ({
      role: msg.role === 'ai' ? 'model' : 'user',
      parts: [{ text: msg.text }]
    })),
    {
      role: 'user',
      parts: [{ text: "请生成总结。" }]
    }
  ];

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: contents as any,
    });
    return response.text || "无法生成总结。";
  } catch (error) {
    console.error("Summary error:", error);
    return "星星们正在休息，暂时无法总结。";
  }
};
