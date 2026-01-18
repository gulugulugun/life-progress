import { Router } from 'express';
import { scrapeWeChatArticle } from '../services/scraper';
import { analyzeArticle, chatWithAI } from '../services/analyzer';
import { parseRSS, parseWeWeJSON, RSSArticle } from '../services/rss';
import { createClient } from '@supabase/supabase-js';

const router = Router();

// Supabase client (懒加载，避免模块加载时环境变量未就绪)
let supabase: ReturnType<typeof createClient> | null = null;
function getSupabase() {
  if (!supabase) {
    const supabaseUrl = process.env.SUPABASE_URL!;
    const supabaseKey = process.env.SUPABASE_ANON_KEY!;
    supabase = createClient(supabaseUrl, supabaseKey);
  }
  return supabase;
}

// RSS 订阅源接口
interface RSSFeed {
  name: string;
  url: string;
}

// 批量抓取文章接口
router.post('/fetch-articles', async (req, res) => {
  try {
    // 从环境变量读取订阅源配置
    const feedsConfig = process.env.RSS_FEEDS || '[]';
    let feeds: RSSFeed[] = [];
    
    try {
      feeds = JSON.parse(feedsConfig);
    } catch (e) {
      return res.status(400).json({ 
        success: false, 
        error: 'RSS_FEEDS 环境变量格式错误，需要 JSON 数组' 
      });
    }

    if (feeds.length === 0) {
      return res.status(400).json({ 
        success: false, 
        error: '未配置 RSS 订阅源，请在 .env 中设置 RSS_FEEDS' 
      });
    }

    const results: { name: string; count: number; error?: string }[] = [];
    let totalNew = 0;
    const newArticles: { id: string; title: string; link: string; source: string; pub_date: string | null }[] = [];

    for (const feed of feeds) {
      try {
        // 根据 URL 后缀判断解析方式
        const isJSON = feed.url.endsWith('.json');
        const articles: RSSArticle[] = isJSON 
          ? await parseWeWeJSON(feed.url)
          : await parseRSS(feed.url);

        console.log(`[RSS] ${feed.name}: 解析到 ${articles.length} 篇文章`);

        let newCount = 0;
        
        for (const article of articles) {
          // upsert 到数据库，按 link 去重
          const { data, error } = await getSupabase()
            .from('articles')
            .upsert({
              title: article.title,
              link: article.link,
              source: feed.name,
              pub_date: article.pubDate ? new Date(article.pubDate).toISOString() : null,
              created_at: new Date().toISOString(),
            }, { 
              onConflict: 'link',
              ignoreDuplicates: true 
            })
            .select();
          
          if (error) {
            console.error(`[RSS] 保存失败: ${article.title}`, error.message);
          } else if (data && data.length > 0) {
            newCount++;
            newArticles.push({
              id: data[0].id,
              title: data[0].title,
              link: data[0].link,
              source: data[0].source,
              pub_date: data[0].pub_date,
            });
          }
        }

        results.push({ name: feed.name, count: newCount });
        totalNew += newCount;
      } catch (error: any) {
        results.push({ name: feed.name, count: 0, error: error.message });
      }
    }

    res.json({
      success: true,
      newCount: totalNew,
      results,
      articles: newArticles
    });
  } catch (error: any) {
    res.status(500).json({ 
      success: false, 
      error: '批量抓取失败', 
      message: error.message 
    });
  }
});

// 抓取文章接口
router.get('/fetch-article', async (req, res) => {
  const { url } = req.query;

  if (!url || typeof url !== 'string') {
    return res.status(400).json({ error: 'URL is required' });
  }

  try {
    const result = await scrapeWeChatArticle(url);
    res.json(result);
  } catch (error: any) {
    res.status(500).json({ 
      error: 'Failed to fetch article', 
      message: error.message 
    });
  }
});

// AI 分析接口
router.post('/analyze', async (req, res) => {
  const { title, content } = req.body;
  if (!title || !content) {
    return res.status(400).json({ error: 'Title and content are required' });
  }

  try {
    const result = await analyzeArticle(title, content);
    res.json(result);
  } catch (error: any) {
    res.status(500).json({ error: 'AI Analysis failed', message: error.message });
  }
});

// AI 对话接口
router.post('/chat', async (req, res) => {
  const { messages, articleContext } = req.body;
  if (!messages || !articleContext) {
    return res.status(400).json({ error: 'Messages and articleContext are required' });
  }

  try {
    const result = await chatWithAI(messages, articleContext);
    res.json({ content: result });
  } catch (error: any) {
    res.status(500).json({ error: 'AI Chat failed', message: error.message });
  }
});

export default router;
