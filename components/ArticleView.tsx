import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { supabase } from '../services/supabaseClient';
import { analyzeArticleWithAI, scrapeArticleContent, fetchArticlesFromRSS, FetchedArticle } from '../services/articleService';
import type { Article, ArticleAnalysis, ChatMessage, SavedSummary } from '../types';

interface ArticleViewProps {
  userId: string;
}

export const ArticleView: React.FC<ArticleViewProps> = ({ userId }) => {
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'saved'>('all');
  const [message, setMessage] = useState('');
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [selectedArticle, setSelectedArticle] = useState<Article | null>(null);
  const [fetching, setFetching] = useState(false);
  const [fetchedArticles, setFetchedArticles] = useState<FetchedArticle[]>([]);
  const [showFetchResult, setShowFetchResult] = useState(false);

  useEffect(() => {
    loadArticles();
  }, [userId]);

  const loadArticles = async () => {
    setLoading(true);
    // 查询用户文章和公共文章（user_id 为空的 RSS 抓取文章）
    const { data, error } = await supabase
      .from('articles')
      .select('*')
      .or(`user_id.eq.${userId},user_id.is.null`)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('加载文章失败:', error);
    } else {
      setArticles(data || []);
    }
    setLoading(false);
  };

  const deleteArticle = async (id: string) => {
    if (!confirm('确定要删除这篇文章吗？')) return;
    
    const { error } = await supabase
      .from('articles')
      .delete()
      .eq('id', id);

    if (error) {
      setMessage('❌ 删除失败');
    } else {
      setArticles(articles.filter(a => a.id !== id));
      setMessage('✅ 已删除');
    }
  };

  const handleAddSuccess = (newArticle: Article) => {
    setArticles([newArticle, ...articles]);
    setSelectedArticle(newArticle);
    setMessage('✅ 文章添加成功');
  };

  const handleSaveComplete = () => {
    loadArticles();
  };

  const handleFetchArticles = async () => {
    setFetching(true);
    setMessage('');
    
    try {
      const result = await fetchArticlesFromRSS();
      if (result.success) {
        if (result.newCount > 0) {
          setFetchedArticles(result.articles);
          setShowFetchResult(true);
          setMessage(`✅ 成功抓取 ${result.newCount} 篇新文章`);
        } else {
          setMessage('📭 没有新文章');
        }
      } else {
        setMessage(`❌ ${result.error || '抓取失败'}`);
      }
    } catch (error: any) {
      setMessage(`❌ ${error.message || '抓取失败'}`);
    }
    
    setFetching(false);
  };

  const handleCloseFetchResult = () => {
    setShowFetchResult(false);
    setFetchedArticles([]);
    loadArticles();
  };

  const handleAnalyzeFromFetch = (article: FetchedArticle) => {
    // 转换为 Article 类型并打开分析弹窗
    const fullArticle: Article = {
      id: article.id,
      user_id: userId,
      title: article.title,
      link: article.link,
      source: article.source,
      pub_date: article.pub_date,
      content: null,
      saved_summary: null,
      created_at: new Date().toISOString(),
    };
    setShowFetchResult(false);
    setSelectedArticle(fullArticle);
  };

  const filteredArticles = articles.filter(article => {
    if (filter === 'all') return true;
    if (filter === 'saved') return !!article.saved_summary;
    return true;
  });

  const stats = {
    total: articles.length,
    saved: articles.filter(a => !!a.saved_summary).length,
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-amber-400"></div>
        <span className="ml-3 text-amber-200/60">正在加载文章...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="text-center mb-8">
        <h2 className="text-2xl font-bold text-amber-100 romantic-font">文章收藏</h2>
        <p className="text-amber-200/60 text-sm mt-2">收集值得阅读的文章，让 AI 帮你提炼精华</p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex gap-2">
          <button
            onClick={() => setFilter('all')}
            className={`px-4 py-2 rounded-full text-sm transition-all ${
              filter === 'all'
                ? 'bg-amber-500/30 text-amber-200 border border-amber-400/50'
                : 'glass-card text-amber-200/60 hover:text-amber-200'
            }`}
          >
            全部 ({stats.total})
          </button>
          <button
            onClick={() => setFilter('saved')}
            className={`px-4 py-2 rounded-full text-sm transition-all ${
              filter === 'saved'
                ? 'bg-emerald-500/30 text-emerald-200 border border-emerald-400/50'
                : 'glass-card text-emerald-200/60 hover:text-emerald-200'
            }`}
          >
            已保存 ({stats.saved})
          </button>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleFetchArticles}
            disabled={fetching}
            className="px-5 py-2.5 bg-gradient-to-r from-violet-500 to-purple-500 text-white rounded-xl font-medium hover:from-violet-600 hover:to-purple-600 transition-all shadow-lg shadow-violet-500/20 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {fetching ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                抓取中...
              </>
            ) : (
              <>
                <i className="fas fa-rss"></i>
                抓取文章
              </>
            )}
          </button>
          <button
            onClick={() => setShowAddDialog(true)}
            className="px-5 py-2.5 bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-xl font-medium hover:from-amber-600 hover:to-orange-600 transition-all shadow-lg shadow-amber-500/20"
          >
            <i className="fas fa-plus mr-2"></i>
            添加文章
          </button>
        </div>
      </div>

      {message && (
        <div className="p-3 glass-card rounded-xl text-amber-200 text-sm animate-fade-in-up">
          {message}
        </div>
      )}

      {filteredArticles.length === 0 ? (
        <div className="text-center py-16 glass-card rounded-2xl">
          <i className="fas fa-book-open text-4xl text-amber-400/30 mb-4"></i>
          <p className="text-amber-200/60 text-lg mb-2">暂无文章</p>
          <p className="text-amber-200/40 text-sm">点击「添加文章」收藏感兴趣的文章</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {filteredArticles.map(article => (
            <ArticleCard
              key={article.id}
              article={article}
              onDelete={deleteArticle}
              onAnalyze={setSelectedArticle}
            />
          ))}
        </div>
      )}

      {showAddDialog && createPortal(
        <AddArticleDialog
          userId={userId}
          onClose={() => setShowAddDialog(false)}
          onSuccess={handleAddSuccess}
        />,
        document.body
      )}

      {selectedArticle && createPortal(
        <AnalysisDialog
          article={selectedArticle}
          onClose={() => {
            setSelectedArticle(null);
            loadArticles(); // 关闭时刷新列表，确保已读状态同步
          }}
          onSave={handleSaveComplete}
        />,
        document.body
      )}

      {showFetchResult && createPortal(
        <FetchResultDialog
          articles={fetchedArticles}
          onClose={handleCloseFetchResult}
          onAnalyze={handleAnalyzeFromFetch}
        />,
        document.body
      )}
    </div>
  );
};

// 文章卡片
const ArticleCard: React.FC<{
  article: Article;
  onDelete: (id: string) => void;
  onAnalyze: (article: Article) => void;
}> = ({ article, onDelete, onAnalyze }) => {
  const pubDate = article.pub_date
    ? new Date(article.pub_date).toLocaleDateString('zh-CN', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : null;

  const isSaved = !!article.saved_summary;

  return (
    <div className={`glass-card rounded-2xl p-6 transition-all relative group hover:translate-y-[-2px] ${
      article.is_read ? 'bg-emerald-500/[0.02] border-emerald-500/10' : 'border-white/5'
    } ${isSaved ? 'ring-1 ring-emerald-400/20' : ''}`}>
      {/* 已读标记 - 更加高级的印章感设计 */}
      {article.is_read && (
        <div className="absolute -top-2.5 -right-2.5 w-8 h-8 z-30 flex items-center justify-center animate-in zoom-in duration-500">
          <div className="absolute inset-0 bg-emerald-500 rounded-full blur-[8px] opacity-40 group-hover:opacity-60 transition-opacity"></div>
          <div className="relative w-full h-full bg-gradient-to-br from-emerald-400 via-emerald-500 to-emerald-600 rounded-full flex items-center justify-center shadow-xl border-[3px] border-[#0f172a] transform group-hover:rotate-12 transition-transform duration-300">
            <i className="fas fa-check text-[12px] text-white drop-shadow-md"></i>
          </div>
        </div>
      )}
      
      <div className="flex items-start justify-between gap-4">
        <h3 className="flex-1 text-lg font-semibold text-amber-100 line-clamp-2">{article.title}</h3>
        {isSaved && (
          <span className="shrink-0 px-2 py-1 text-xs rounded-full font-medium bg-emerald-500/20 text-emerald-300 flex items-center gap-1">
            <i className="fas fa-check text-xs"></i>已保存
          </span>
        )}
      </div>

      <div className="flex items-center gap-3 mt-3 text-sm text-amber-200/50">
        {article.source && <span className="bg-white/5 px-2 py-0.5 rounded">{article.source}</span>}
        {pubDate && <span>{pubDate}</span>}
      </div>

      {article.saved_summary && (
        <div className="mt-4 space-y-2">
          <p className="text-sm text-amber-200/70 line-clamp-2">{article.saved_summary.summary}</p>
          {article.saved_summary.insights?.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {article.saved_summary.insights.slice(0, 2).map((insight, i) => (
                <span key={i} className="text-xs bg-indigo-500/20 text-indigo-300 px-2 py-1 rounded">
                  {insight.point}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="mt-4 flex items-center justify-between">
        <div className="flex gap-2">
          <a
            href={article.link}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-1.5 text-sm glass-card text-amber-200/70 rounded-lg hover:text-amber-200 transition-colors"
          >
            查看原文 <i className="fas fa-external-link-alt text-xs ml-1"></i>
          </a>
          <button
            onClick={() => onAnalyze(article)}
            className="px-3 py-1.5 text-sm bg-violet-500/30 text-violet-200 rounded-lg hover:bg-violet-500/50 transition-colors"
          >
            {isSaved ? '查看总结' : 'AI 分析'}
          </button>
        </div>
        <button
          onClick={() => onDelete(article.id)}
          className="text-xs px-2 py-1 text-rose-400/60 hover:text-rose-300 hover:bg-rose-500/20 rounded transition-colors"
        >
          删除
        </button>
      </div>
    </div>
  );
};

// 添加文章弹窗
const AddArticleDialog: React.FC<{
  userId: string;
  onClose: () => void;
  onSuccess: (article: Article) => void;
}> = ({ userId, onClose, onSuccess }) => {
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [source, setSource] = useState('');
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [scraping, setScraping] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scraped, setScraped] = useState(false);

  // 检测是否为微信文章链接
  const isWeChatUrl = (link: string) => {
    return link.includes('mp.weixin.qq.com') || link.includes('weixin.qq.com');
  };

  // 一键抓取
  const handleScrape = async () => {
    const trimmedUrl = url.trim();
    if (!trimmedUrl) {
      setError('请先输入文章链接');
      return;
    }
    if (!trimmedUrl.startsWith('http://') && !trimmedUrl.startsWith('https://')) {
      setError('请输入有效的链接');
      return;
    }

    setScraping(true);
    setError(null);

    try {
      const result = await scrapeArticleContent(trimmedUrl);
      if (result.metadata.title && result.metadata.title !== '抓取失败') {
        setTitle(result.metadata.title);
        if (result.metadata.source) setSource(result.metadata.source);
        if (result.content) setContent(result.content);
        setScraped(true);
      } else {
        setError('抓取失败，请手动输入信息或稍后重试');
      }
    } catch (e: any) {
      setError(e.message || '抓取失败');
    }
    setScraping(false);
  };

  const handleSubmit = async () => {
    const trimmedTitle = title.trim();
    const trimmedUrl = url.trim();
    
    if (!trimmedTitle) {
      setError('请输入文章标题');
      return;
    }
    if (!trimmedUrl) {
      setError('请输入文章链接');
      return;
    }
    if (!trimmedUrl.startsWith('http://') && !trimmedUrl.startsWith('https://')) {
      setError('请输入有效的链接');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const { data: existing } = await supabase
        .from('articles')
        .select('id')
        .eq('user_id', userId)
        .eq('link', trimmedUrl)
        .single();

      if (existing) {
        setError('该文章已存在');
        setLoading(false);
        return;
      }

      const { data, error: insertError } = await supabase
        .from('articles')
        .insert({
          user_id: userId,
          title: trimmedTitle,
          link: trimmedUrl,
          source: source.trim() || null,
          content: content.trim() || null,
        })
        .select()
        .single();

      if (insertError) throw insertError;
      onSuccess(data);
      onClose();
    } catch (e: any) {
      setError(e.message || '添加失败');
    }
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="glass-panel rounded-2xl shadow-2xl w-full max-w-md animate-fade-in-up">
        <div className="flex items-center justify-between p-5 border-b border-white/10">
          <h2 className="text-lg font-semibold text-amber-100">
            <i className="fas fa-plus-circle mr-2 text-amber-400"></i>添加文章
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-lg text-amber-200/60 hover:text-amber-200">
            <i className="fas fa-times"></i>
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* 链接输入 + 抓取按钮 */}
          <div>
            <label className="block text-sm font-medium text-amber-200/80 mb-2">
              文章链接 <span className="text-rose-400">*</span>
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={url}
                onChange={(e) => { setUrl(e.target.value); setError(null); setScraped(false); }}
                placeholder="粘贴微信公众号文章链接"
                disabled={loading || scraping}
                className="flex-1 px-4 py-3 glass-input rounded-xl text-amber-100 placeholder-amber-200/30 focus:ring-2 focus:ring-amber-400/50 focus:outline-none disabled:opacity-50"
              />
              <button
                onClick={handleScrape}
                disabled={loading || scraping || !url.trim()}
                className="px-4 py-3 bg-gradient-to-r from-violet-500 to-purple-500 text-white rounded-xl font-medium hover:from-violet-600 hover:to-purple-600 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 shrink-0"
              >
                {scraping ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    抓取中
                  </>
                ) : (
                  <>
                    <i className="fas fa-magic"></i>
                    抓取
                  </>
                )}
              </button>
            </div>
            {isWeChatUrl(url) && !scraped && (
              <p className="text-xs text-violet-300/70 mt-2">
                <i className="fas fa-info-circle mr-1"></i>
                检测到微信链接，点击「抓取」自动获取标题和正文
              </p>
            )}
          </div>

          {scraped && (
            <div className="p-3 bg-emerald-500/20 text-emerald-300 rounded-xl text-sm flex items-center gap-2">
              <i className="fas fa-check-circle"></i>
              已自动抓取标题和正文内容
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-amber-200/80 mb-2">
              文章标题 <span className="text-rose-400">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => { setTitle(e.target.value); setError(null); }}
              placeholder="请输入文章标题"
              disabled={loading || scraping}
              className="w-full px-4 py-3 glass-input rounded-xl text-amber-100 placeholder-amber-200/30 focus:ring-2 focus:ring-amber-400/50 focus:outline-none disabled:opacity-50"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-amber-200/80 mb-2">来源（选填）</label>
            <input
              type="text"
              value={source}
              onChange={(e) => setSource(e.target.value)}
              placeholder="如：公众号名称"
              disabled={loading || scraping}
              className="w-full px-4 py-3 glass-input rounded-xl text-amber-100 placeholder-amber-200/30 focus:ring-2 focus:ring-amber-400/50 focus:outline-none disabled:opacity-50"
            />
          </div>

          {content && (
            <div className="p-3 bg-white/5 rounded-xl">
              <p className="text-xs text-amber-200/60 mb-1">已抓取正文 ({content.length} 字)</p>
              <p className="text-sm text-amber-200/80 line-clamp-3">{content.slice(0, 200)}...</p>
            </div>
          )}

          {error && <div className="p-3 bg-rose-500/20 text-rose-300 rounded-xl text-sm">{error}</div>}
        </div>

        <div className="flex justify-end gap-3 p-5 border-t border-white/10">
          <button onClick={onClose} disabled={loading || scraping} className="px-4 py-2 text-amber-200/60 hover:text-amber-200 hover:bg-white/5 rounded-xl disabled:opacity-50">
            取消
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading || scraping || !title.trim() || !url.trim()}
            className="px-5 py-2 bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-xl font-medium hover:from-amber-600 hover:to-orange-600 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {loading && <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>}
            {loading ? '添加中...' : '添加'}
          </button>
        </div>
      </div>
    </div>
  );
};

// 分析弹窗
const AnalysisDialog: React.FC<{
  article: Article;
  onClose: () => void;
  onSave: () => void;
}> = ({ article, onClose, onSave }) => {
  const [loading, setLoading] = useState(false);
  const [scraping, setScraping] = useState(false);
  const [content, setContent] = useState<string>(article.content || '');
  const [analysis, setAnalysis] = useState<ArticleAnalysis | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [saving, setSaving] = useState(false);
  const [markingRead, setMarkingRead] = useState(false);
  const [isRead, setIsRead] = useState(article.is_read || false);
  const [error, setError] = useState<string | null>(null);
  const [showContentInput, setShowContentInput] = useState(!article.saved_summary && !article.content);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (article.saved_summary) {
      setAnalysis(article.saved_summary);
      setShowContentInput(false);
    } else if (article.content && !analysis) {
      // 如果有内容但没有分析结果，自动开始分析
      autoAnalyze();
    } else if (!article.content && article.link && !scraping) {
      // 如果没有内容但有链接，自动抓取
      autoScrape();
    }
  }, [article.saved_summary, article.content]);

  const autoScrape = async () => {
    if (!article.link) return;
    
    setScraping(true);
    setError(null);

    try {
      const result = await scrapeArticleContent(article.link);
      if (result.content) {
        setContent(result.content);
        // 抓取成功后自动开始分析
        setLoading(true);
        setScraping(false);
        
        const analysisResult = await analyzeArticleWithAI(article.title, result.content);
        setAnalysis(analysisResult);
        setShowContentInput(false);
        
        // 保存内容到数据库
        await supabase.from('articles').update({ content: result.content }).eq('id', article.id);
      } else {
        setError('无法抓取文章内容，请手动粘贴');
        setShowContentInput(true);
      }
    } catch (e: any) {
      setError(e.message || '抓取失败，请手动粘贴内容');
      setShowContentInput(true);
    }
    setScraping(false);
    setLoading(false);
  };

  const autoAnalyze = async () => {
    if (!article.content) return;
    
    setLoading(true);
    setError(null);
    setShowContentInput(false);

    try {
      const result = await analyzeArticleWithAI(article.title, article.content);
      setAnalysis(result);
    } catch (e: any) {
      setError(e.message || '分析失败，请重试');
      setShowContentInput(true);
    }
    setLoading(false);
  };

  const startAnalysis = async () => {
    if (!content.trim()) {
      setError('请先粘贴文章内容');
      return;
    }

    setLoading(true);
    setError(null);
    setShowContentInput(false);

    try {
      const result = await analyzeArticleWithAI(article.title, content);
      setAnalysis(result);

      // 保存内容到数据库
      await supabase.from('articles').update({ content }).eq('id', article.id);
    } catch (e: any) {
      setError(e.message || '分析失败');
    }
    setLoading(false);
  };

  const sendMessage = async () => {
    if (!input.trim() || !content || streaming) return;

    const userMessage: ChatMessage = { role: 'user', content: input };
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInput('');
    setStreaming(true);

    try {
      const { chatWithAI } = await import('../services/articleService');
      const responseText = await chatWithAI(newMessages, content);
      setMessages([...newMessages, { role: 'assistant', content: responseText }]);
    } catch {
      setMessages([...newMessages, { role: 'assistant', content: '抱歉，回复失败，请重试' }]);
    }
    setStreaming(false);
  };

  const handleSave = async () => {
    if (!analysis) return;
    setSaving(true);

    const savedSummary: SavedSummary = { ...analysis, saved_at: new Date().toISOString() };
    // 保存时同时标记为已读
    const { error } = await supabase.from('articles').update({ saved_summary: savedSummary, is_read: true }).eq('id', article.id);

    setSaving(false);
    if (error) {
      setError('保存失败');
    } else {
      onSave();
      onClose();
    }
  };

  const handleMarkRead = async () => {
    setMarkingRead(true);
    const { error } = await supabase.from('articles').update({ is_read: true }).eq('id', article.id);
    setMarkingRead(false);
    if (error) {
      setError('标记失败');
    } else {
      setIsRead(true);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/40 backdrop-blur-md p-4 md:p-10">
      <div className="glass-panel rounded-[2rem] shadow-[0_0_50px_rgba(0,0,0,0.3)] w-full max-w-6xl max-h-[90vh] flex flex-col animate-fade-in-up overflow-hidden border border-white/20 relative bg-white/[0.02]">
        {/* 顶部标题栏 */}
        <div className="flex items-center justify-between px-8 py-6 border-b border-white/10 bg-white/[0.03] backdrop-blur-xl">
          <div className="flex-1">
            <div className="flex items-center gap-3">
              <span className="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-400 text-[10px] font-bold uppercase tracking-wider border border-amber-500/20">AI Analysis</span>
              <h2 className="text-xl font-bold text-white line-clamp-1">{article.title}</h2>
            </div>
            <div className="flex items-center gap-4 mt-1.5 text-xs text-slate-400">
              {article.source && <span className="flex items-center gap-1"><i className="fas fa-at"></i>{article.source}</span>}
              <span className="w-1 h-1 rounded-full bg-white/10"></span>
              <a href={article.link} target="_blank" rel="noopener noreferrer" className="hover:text-indigo-300 transition-colors flex items-center gap-1">
                查看原文 <i className="fas fa-external-link-alt text-[9px]"></i>
              </a>
            </div>
          </div>
          <button onClick={onClose} className="ml-6 p-2.5 hover:bg-white/10 rounded-2xl text-slate-400 hover:text-white transition-all border border-transparent hover:border-white/10">
            <i className="fas fa-times text-xl"></i>
          </button>
        </div>

        <div className="flex-1 overflow-hidden flex flex-col lg:flex-row">
          {/* 左侧：分析结果 */}
          <div className="flex-[1.3] overflow-y-auto p-8 space-y-8 border-b lg:border-b-0 lg:border-r border-white/10 custom-scrollbar">
            {showContentInput && !loading && !analysis && (
              <div className="space-y-6 animate-fade-in">
                <div className="p-8 bg-white/5 rounded-[2rem] border border-white/10">
                  <h4 className="text-amber-200 font-bold mb-4 flex items-center gap-2 text-lg">
                    <i className="fas fa-file-alt text-amber-400"></i> 文章正文
                  </h4>
                  <textarea
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="在此粘贴文章内容..."
                    className="w-full h-80 px-6 py-4 glass-input rounded-2xl text-amber-100 placeholder-amber-200/10 focus:ring-2 focus:ring-amber-400/30 focus:outline-none resize-none bg-black/40 text-lg leading-relaxed border-white/5"
                  />
                </div>
                <button
                  onClick={startAnalysis}
                  disabled={!content.trim()}
                  className="w-full px-8 py-5 bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 text-white rounded-2xl font-black text-lg hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50 transition-all shadow-xl shadow-orange-500/20 uppercase tracking-widest"
                >
                  <i className="fas fa-bolt mr-2"></i> 启动 AI 深度解析
                </button>
              </div>
            )}

            {scraping && (
              <div className="flex flex-col items-center justify-center py-24 animate-pulse">
                <div className="relative w-20 h-20">
                  <div className="absolute inset-0 rounded-full border-4 border-violet-400/10 border-t-violet-400 animate-spin"></div>
                  <div className="absolute inset-4 rounded-full border-4 border-purple-400/10 border-b-purple-400 animate-spin-slow"></div>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <i className="fas fa-download text-2xl text-violet-400"></i>
                  </div>
                </div>
                <p className="mt-8 text-xl font-medium text-violet-100/80 tracking-tight">正在抓取原文内容...</p>
                <p className="mt-2 text-sm text-violet-200/30">从微信公众号获取文章</p>
              </div>
            )}

            {loading && (
              <div className="flex flex-col items-center justify-center py-24 animate-pulse">
                <div className="relative w-20 h-20">
                  <div className="absolute inset-0 rounded-full border-4 border-amber-400/10 border-t-amber-400 animate-spin"></div>
                  <div className="absolute inset-4 rounded-full border-4 border-orange-400/10 border-b-orange-400 animate-spin-slow"></div>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <i className="fas fa-brain text-2xl text-amber-400"></i>
                  </div>
                </div>
                <p className="mt-8 text-xl font-medium text-amber-100/80 tracking-tight">智算中，正在构建知识图谱...</p>
                <p className="mt-2 text-sm text-amber-200/30">Gemini 正在为您提炼核心逻辑</p>
              </div>
            )}

            {error && (
              <div className="p-6 bg-rose-500/10 border border-rose-500/20 text-rose-300 rounded-[1.5rem] flex items-start gap-4 animate-shake">
                <i className="fas fa-exclamation-triangle mt-1"></i>
                <div>
                  <p className="font-bold">分析中断</p>
                  <p className="text-sm opacity-80 mt-1">{error}</p>
                </div>
              </div>
            )}

            {analysis && (
              <div className="space-y-10 animate-fade-in">
                {/* 值得阅读标记 */}
                <div className="flex items-start gap-4 p-5 bg-white/5 rounded-2xl border border-white/5">
                  <div className={`flex shrink-0 items-center justify-center w-12 h-12 rounded-full text-xl ${
                    analysis.worthReading ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/10 text-amber-200/30'
                  }`}>
                    <i className={`fas ${analysis.worthReading ? 'fa-check-double' : 'fa-minus'}`}></i>
                  </div>
                  <div>
                    <p className={`font-bold text-lg ${analysis.worthReading ? 'text-emerald-400' : 'text-amber-200/60'}`}>
                      {analysis.worthReading ? '深度好文，建议精读' : '快速浏览即可'}
                    </p>
                    {analysis.reason && <p className="text-sm text-amber-200/40 mt-1 leading-relaxed">{analysis.reason}</p>}
                  </div>
                </div>

                {/* 摘要 */}
                <section>
                  <h4 className="text-[10px] font-black text-indigo-300/30 uppercase tracking-[0.3em] mb-4 flex items-center gap-3">
                    <span className="w-12 h-[1px] bg-indigo-300/10"></span> Abstract 摘要
                  </h4>
                  <div className="relative">
                    <div className="absolute -left-4 top-0 bottom-0 w-1 bg-gradient-to-b from-indigo-400/50 to-transparent rounded-full"></div>
                    <p className="text-xl leading-relaxed text-white font-medium pl-4">
                      {analysis.summary}
                    </p>
                  </div>
                </section>

                {/* 核心观点 */}
                {analysis.insights?.length > 0 && (
                  <section>
                    <h4 className="text-[10px] font-black text-indigo-300/30 uppercase tracking-[0.3em] mb-4 flex items-center gap-3">
                      <span className="w-12 h-[1px] bg-indigo-300/10"></span> Key Insights 深度洞察
                    </h4>
                    <div className="space-y-4">
                      {analysis.insights.map((insight, i) => (
                        <div key={i} className="p-6 bg-white/[0.03] rounded-2xl border border-white/5 hover:bg-white/[0.06] hover:border-indigo-400/30 transition-all duration-300 group">
                          <div className="flex gap-4">
                            <span className="text-2xl font-black text-indigo-400/10 group-hover:text-indigo-400/30 transition-colors">0{i+1}</span>
                            <div>
                              <p className="font-bold text-lg text-white group-hover:text-indigo-300 transition-colors">
                                {insight.point}
                              </p>
                              <p className="text-sm text-slate-400 mt-2 leading-relaxed italic border-l-2 border-white/10 pl-4">{insight.evidence}</p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {/* 金句 & 概念 */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-4">
                  {analysis.quotes?.length > 0 && (
                    <section>
                      <h4 className="text-[10px] font-black text-indigo-300/30 uppercase tracking-[0.3em] mb-4">Golden Quotes 金句</h4>
                      <div className="space-y-5">
                        {analysis.quotes.map((quote, i) => (
                          <div key={i} className="relative group">
                            <i className="fas fa-quote-left text-indigo-400/10 text-3xl absolute -left-2 -top-2"></i>
                            <p className="text-slate-300 text-base leading-relaxed relative z-10 pl-4 border-l border-indigo-400/20 group-hover:text-white transition-colors">
                              {quote}
                            </p>
                          </div>
                        ))}
                      </div>
                    </section>
                  )}

                  {analysis.newConcepts?.length > 0 && (
                    <section>
                      <h4 className="text-[10px] font-black text-indigo-300/30 uppercase tracking-[0.3em] mb-4">Concepts 知识卡片</h4>
                      <div className="flex flex-wrap gap-2.5">
                        {analysis.newConcepts.map((concept, i) => (
                          <div key={i} className="px-4 py-2 bg-white/5 border border-white/10 rounded-xl group relative cursor-help hover:bg-indigo-500/10 hover:border-indigo-500/30 transition-all">
                            <span className="text-slate-200 font-bold text-sm">{concept.term}</span>
                            <div className="absolute bottom-full left-0 mb-3 w-64 p-4 bg-gray-900/95 backdrop-blur-xl text-xs text-white rounded-2xl opacity-0 group-hover:opacity-100 pointer-events-none transition-all shadow-2xl z-[10000] border border-white/10 leading-relaxed">
                              <p className="font-bold text-indigo-400 mb-1">{concept.term}</p>
                              {concept.explanation}
                              <div className="absolute top-full left-6 border-8 border-transparent border-t-gray-900/95"></div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* 右侧：AI 对话 */}
          <div className="flex-[0.9] flex flex-col bg-white/[0.01] backdrop-blur-sm min-h-[450px]">
            <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between bg-white/[0.03]">
              <div className="flex items-center gap-3">
                <div className="w-2 h-2 rounded-full bg-indigo-400 animate-pulse"></div>
                <h4 className="text-xs font-black text-indigo-100/60 uppercase tracking-[0.2em]">AI Assistant</h4>
              </div>
              <div className="flex gap-1">
                <div className="w-1 h-1 rounded-full bg-white/20"></div>
                <div className="w-1 h-1 rounded-full bg-white/20"></div>
                <div className="w-1 h-1 rounded-full bg-white/20"></div>
              </div>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar bg-gradient-to-b from-transparent to-black/20">
              {messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center px-12 text-center">
                  <div className="w-20 h-20 rounded-[2rem] bg-white/5 flex items-center justify-center mb-6 border border-white/5">
                    <i className="fas fa-comment-alt text-3xl text-indigo-400/20"></i>
                  </div>
                  <h5 className="text-white/80 font-bold mb-2 text-lg">深度对话</h5>
                  <p className="text-sm text-slate-500 leading-relaxed">对文章有任何疑问，或想探讨更深层的逻辑？在此处开始追问 AI。</p>
                </div>
              ) : (
                messages.map((msg, i) => (
                  <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-fade-in-up`}>
                    <div className={`max-w-[90%] p-5 rounded-[1.5rem] text-sm shadow-sm ${
                      msg.role === 'user' 
                        ? 'bg-indigo-500/20 text-indigo-100 border border-indigo-500/20 rounded-tr-none' 
                        : 'bg-white/5 text-slate-200 border border-white/5 rounded-tl-none'
                    }`}>
                      <p className="leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                    </div>
                  </div>
                ))
              )}
              {streaming && (
                <div className="flex justify-start animate-fade-in">
                  <div className="bg-white/5 p-5 rounded-[1.5rem] border border-white/5 rounded-tl-none">
                    <div className="flex gap-2">
                      <span className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce [animation-duration:0.8s]"></span>
                      <span className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce [animation-duration:0.8s] [animation-delay:0.2s]"></span>
                      <span className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce [animation-duration:0.8s] [animation-delay:0.4s]"></span>
                    </div>
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* 对话输入框 */}
            <div className="p-6 bg-white/[0.02] border-t border-white/10">
              <div className="relative group">
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      sendMessage();
                    }
                  }}
                  placeholder="输入您的问题..."
                  disabled={streaming || !analysis}
                  rows={2}
                  className="w-full px-6 py-4 pb-14 glass-input rounded-2xl text-white placeholder-slate-500 focus:ring-2 focus:ring-indigo-400/30 focus:outline-none disabled:opacity-50 resize-none bg-black/40 border-white/5 transition-all text-base"
                />
                <div className="absolute right-3 bottom-3 flex items-center gap-3">
                   <span className="text-[10px] text-slate-500 font-medium">Enter 发送 / Shift 换行</span>
                   <button
                    onClick={sendMessage}
                    disabled={!input.trim() || streaming || !analysis}
                    className="p-3 bg-indigo-600 text-white rounded-xl hover:bg-indigo-500 active:scale-95 disabled:opacity-20 transition-all shadow-lg shadow-indigo-500/20"
                  >
                    <i className="fas fa-paper-plane"></i>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 底部操作栏 */}
        <div className="px-8 py-5 border-t border-white/10 bg-white/[0.03] backdrop-blur-xl flex items-center justify-between">
          <div className="flex items-center gap-3">
             <div className="flex -space-x-2">
                <div className="w-6 h-6 rounded-full bg-amber-500/20 border border-white/10 flex items-center justify-center text-[10px] text-amber-400">G</div>
                <div className="w-6 h-6 rounded-full bg-emerald-500/20 border border-white/10 flex items-center justify-center text-[10px] text-emerald-400">S</div>
             </div>
             <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
               {analysis ? 'Analysis Synced' : 'Ready to Process'}
             </span>
          </div>
          <div className="flex gap-4">
            <button 
              onClick={onClose} 
              className="px-6 py-3 text-slate-400 hover:text-white hover:bg-white/5 rounded-xl transition-all font-bold text-sm uppercase tracking-wider"
            >
              关闭
            </button>
            {analysis && !isRead && (
              <button
                onClick={handleMarkRead}
                disabled={markingRead}
                className="px-6 py-3 bg-white/10 text-slate-300 hover:bg-white/20 hover:text-white rounded-xl font-bold text-sm hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 transition-all flex items-center gap-2 uppercase tracking-wider border border-white/10"
              >
                {markingRead ? (
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                ) : (
                  <i className="fas fa-check"></i>
                )}
                {markingRead ? '处理中...' : '已读'}
              </button>
            )}
            {isRead && (
              <span className="px-6 py-3 text-emerald-400 font-bold text-sm flex items-center gap-2 uppercase tracking-wider">
                <i className="fas fa-check-circle"></i> 已标记为已读
              </span>
            )}
            {analysis && !article.saved_summary && (
              <button
                onClick={handleSave}
                disabled={saving}
                className="px-10 py-3 bg-gradient-to-r from-emerald-500 to-teal-500 text-white rounded-xl font-black text-sm hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 transition-all shadow-xl shadow-emerald-500/30 flex items-center gap-2 uppercase tracking-widest"
              >
                {saving ? (
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                ) : (
                  <i className="fas fa-check-circle"></i>
                )}
                {saving ? 'Saving...' : '保存至永久收藏'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// 抓取结果预览弹窗
const FetchResultDialog: React.FC<{
  articles: FetchedArticle[];
  onClose: () => void;
  onAnalyze: (article: FetchedArticle) => void;
}> = ({ articles, onClose, onAnalyze }) => {
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const toggleSelect = (id: string) => {
    const newSet = new Set(selectedIds);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    setSelectedIds(newSet);
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === articles.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(articles.map(a => a.id)));
    }
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-xl z-50 flex items-center justify-center p-4">
      <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 rounded-3xl w-full max-w-3xl max-h-[85vh] flex flex-col border border-white/10 shadow-2xl">
        {/* 头部 */}
        <div className="px-8 py-6 border-b border-white/10 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-white">抓取结果</h2>
            <p className="text-slate-400 text-sm mt-1">共抓取 {articles.length} 篇新文章，点击文章进行 AI 分析</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-xl transition-colors">
            <i className="fas fa-times text-slate-400 text-lg"></i>
          </button>
        </div>

        {/* 工具栏 */}
        <div className="px-8 py-3 border-b border-white/5 flex items-center justify-between bg-white/[0.02]">
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={selectedIds.size === articles.length && articles.length > 0}
              onChange={toggleSelectAll}
              className="w-4 h-4 rounded border-slate-600 bg-slate-700 text-violet-500 focus:ring-violet-500"
            />
            <span className="text-sm text-slate-400">
              {selectedIds.size > 0 ? `已选择 ${selectedIds.size} 篇` : '全选'}
            </span>
          </label>
          <div className="text-xs text-slate-500">
            按来源分组显示
          </div>
        </div>

        {/* 文章列表 */}
        <div className="flex-1 overflow-y-auto p-4">
          {articles.length === 0 ? (
            <div className="text-center py-16">
              <i className="fas fa-inbox text-4xl text-slate-600 mb-4"></i>
              <p className="text-slate-500">没有新文章</p>
            </div>
          ) : (
            <div className="space-y-2">
              {articles.map((article) => (
                <div
                  key={article.id}
                  className="group flex items-center gap-4 p-4 rounded-xl hover:bg-white/5 transition-all cursor-pointer border border-transparent hover:border-white/10"
                  onClick={() => onAnalyze(article)}
                >
                  <input
                    type="checkbox"
                    checked={selectedIds.has(article.id)}
                    onChange={(e) => {
                      e.stopPropagation();
                      toggleSelect(article.id);
                    }}
                    onClick={(e) => e.stopPropagation()}
                    className="w-4 h-4 rounded border-slate-600 bg-slate-700 text-violet-500 focus:ring-violet-500 flex-shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <h3 className="text-white font-medium truncate group-hover:text-violet-300 transition-colors">
                      {article.title}
                    </h3>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="text-xs px-2 py-0.5 rounded-full bg-violet-500/20 text-violet-300">
                        {article.source}
                      </span>
                      <span className="text-xs text-slate-500">
                        {formatDate(article.pub_date)}
                      </span>
                    </div>
                  </div>
                  <div className="flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                    <span className="text-xs text-violet-400 flex items-center gap-1">
                      <i className="fas fa-brain"></i>
                      分析
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 底部 */}
        <div className="px-8 py-5 border-t border-white/10 bg-white/[0.02] flex items-center justify-between">
          <p className="text-xs text-slate-500">
            点击文章标题可直接进行 AI 分析
          </p>
          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="px-6 py-2.5 text-slate-400 hover:text-white hover:bg-white/5 rounded-xl transition-all font-medium"
            >
              关闭
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ArticleView;
