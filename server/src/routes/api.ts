import { Router } from 'express';
import { scrapeWeChatArticle } from '../services/scraper';
import { analyzeArticle, chatWithAI } from '../services/analyzer';

const router = Router();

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
