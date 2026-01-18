// 文章分析服务
import type { ArticleAnalysis } from '../types';

export interface ArticleMetadata {
  title: string;
  source: string | null;
  pubDate: string | null;
}

export interface FetchedArticle {
  id: string;
  title: string;
  link: string;
  source: string;
  pub_date: string | null;
}

export interface FetchArticlesResult {
  success: boolean;
  newCount: number;
  results: { name: string; count: number; error?: string }[];
  articles: FetchedArticle[];
  error?: string;
}

const API_BASE = '/api';

// 批量从 RSS 订阅源抓取文章
export async function fetchArticlesFromRSS(): Promise<FetchArticlesResult> {
  try {
    const response = await fetch(`${API_BASE}/fetch-articles`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
    });
    
    if (!response.ok) {
      const errorData = await response.json();
    return {
      success: false,
      newCount: 0,
      results: [],
      articles: [],
      error: errorData.error || `请求失败: ${response.status}`
    };
    }
    
    return await response.json();
  } catch (error: any) {
    console.error('批量抓取文章错误:', error);
    return {
      success: false,
      newCount: 0,
      results: [],
      articles: [],
      error: error.message || '网络请求失败'
    };
  }
}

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
