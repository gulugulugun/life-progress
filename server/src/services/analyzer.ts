import axios from 'axios';
import type { ArticleAnalysis } from '../../../types';

// AI 分析 Prompt
const ANALYSIS_PROMPT = `你是一个公众号文章分析助手。你的任务是快速提炼文章的核心价值，帮助用户决定是否值得深读。

严格按以下 JSON 格式输出，不要输出任何其他内容：

{
  "summary": "100字左右的摘要，概括文章主旨",
  "insights": [
    {
      "point": "核心观点（一句话，不超过30字，必须是完整的判断句）",
      "evidence": "支撑该观点的主要论据（50-100字，如果原文只有观点没有论据，写'原文未提供具体论据'）"
    }
  ],
  "quotes": ["金句（原文中最有洞察力或表达力的句子，必须是原文原话）"],
  "newConcepts": [
    {
      "term": "新概念词汇",
      "explanation": "简要解释该概念的含义（20-50字）"
    }
  ],
  "worthReading": true,
  "reason": "简短说明为什么值得/不值得看"
}

重要：只输出 JSON，不要有任何解释文字。`;

export async function analyzeArticle(title: string, content: string): Promise<ArticleAnalysis> {
  const apiKey = process.env.OPENAI_API_KEY;
  const apiBase = process.env.OPENAI_API_BASE || 'https://generativelanguage.googleapis.com/v1beta/openai';
  const model = process.env.AI_MODEL || 'gemini-2.5-flash';

  if (!apiKey) {
    throw new Error('Server: AI API Key not configured');
  }

  const truncatedContent = content.length > 8000 
    ? content.slice(0, 8000) + "...(内容已截断)" 
    : content;

  const prompt = `${ANALYSIS_PROMPT}\n\n标题：${title}\n\n${truncatedContent}`;

  try {
    const response = await axios.post(`${apiBase}/chat/completions`, {
      model,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
    }, {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      }
    });

    const responseText = response.data.choices?.[0]?.message?.content || '';
    
    // 解析 JSON
    let result;
    try {
      result = JSON.parse(responseText);
    } catch {
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        result = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error("Failed to parse AI response as JSON");
      }
    }

    return {
      summary: result.summary || "无摘要",
      insights: result.insights || [],
      quotes: result.quotes || [],
      newConcepts: result.newConcepts || [],
      worthReading: result.worthReading ?? true,
      reason: result.reason || "",
    };
  } catch (error: any) {
    console.error('AI Analysis error:', error.response?.data || error.message);
    throw error;
  }
}

export async function chatWithAI(messages: any[], articleContext: string): Promise<string> {
  const apiKey = process.env.OPENAI_API_KEY;
  const apiBase = process.env.OPENAI_API_BASE || 'https://generativelanguage.googleapis.com/v1beta/openai';
  const model = process.env.AI_MODEL || 'gemini-2.5-flash';

  if (!apiKey) {
    throw new Error('Server: AI API Key not configured');
  }

  const systemPrompt = `你是一个文章分析助手，正在帮助用户分析一篇文章。根据用户的问题，提供相关的分析和见解。\n\n文章内容：\n${articleContext.slice(0, 6000)}`;

  try {
    const response = await axios.post(`${apiBase}/chat/completions`, {
      model,
      messages: [
        { role: 'system', content: systemPrompt },
        ...messages
      ],
      temperature: 0.7,
    }, {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      }
    });

    return response.data.choices?.[0]?.message?.content || '抱歉，无法生成回复';
  } catch (error: any) {
    console.error('AI Chat error:', error.response?.data || error.message);
    throw error;
  }
}
