// 文章分析服务
import type { ArticleAnalysis } from '../types';

export interface ArticleMetadata {
  title: string;
  source: string | null;
  pubDate: string | null;
}

const API_BASE = '/api';

// 抓取文章内容（调用 BFF）
export async function scrapeArticleContent(url: string): Promise<{ content: string | null; metadata: ArticleMetadata }> {
  try {
    const response = await fetch(`${API_BASE}/fetch-article?url=${encodeURIComponent(url)}`);
    if (!response.ok) {
      throw new Error(`BFF Error: ${response.status}`);
    }
    return await response.json();
  } catch (error) {
    console.error(`抓取文章错误: ${url}`, error);
    return { 
      content: null, 
      metadata: { title: "抓取失败", source: null, pubDate: null } 
    };
  }
}

// AI 分析文章（调用 BFF）
export async function analyzeArticleWithAI(
  title: string,
  content: string
): Promise<ArticleAnalysis> {
  const response = await fetch(`${API_BASE}/analyze`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ title, content }),
  });

  if (!response.ok) {
    const errorData = await response.text();
    throw new Error(`BFF AI API 请求失败: ${response.status} - ${errorData}`);
  }

  return await response.json();
}

// AI 对话（追问功能 - 调用 BFF）
export async function chatWithAI(
  messages: { role: 'user' | 'assistant'; content: string }[],
  articleContext: string
): Promise<string> {
  const response = await fetch(`${API_BASE}/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ messages, articleContext }),
  });

  if (!response.ok) {
    const errorData = await response.text();
    throw new Error(`BFF AI Chat 请求失败: ${response.status} - ${errorData}`);
  }

  const data = await response.json();
  return data.content || '抱歉，无法生成回复';
}
