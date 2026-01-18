import axios from 'axios';
import * as cheerio from 'cheerio';

export interface ArticleMetadata {
  title: string;
  source: string | null;
  pubDate: string | null;
}

export interface ScrapedArticle {
  content: string | null;
  metadata: ArticleMetadata;
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(parseInt(code)));
}

function cleanHtml($: cheerio.CheerioAPI, element: cheerio.Cheerio<any>): string {
  // 移除脚本和样式
  element.find('script, style').remove();
  
  // 处理换行
  element.find('br').replaceWith('\n');
  element.find('p').append('\n\n');
  element.find('div').append('\n');
  
  const text = element.text();
  return text
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export async function scrapeWeChatArticle(url: string): Promise<ScrapedArticle> {
  try {
    const response = await axios.get(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8",
        "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
      },
      timeout: 10000
    });

    const html = response.data;
    const $ = cheerio.load(html);

    // 提取标题
    let title = "无标题";
    const ogTitle = $('meta[property="og:title"]').attr('content');
    if (ogTitle) {
      title = decodeHtmlEntities(ogTitle);
    } else {
      title = $('title').text() || "无标题";
    }

    // 提取公众号名称
    let source: string | null = null;
    const jsName = $('#js_name').text().trim();
    if (jsName) {
      source = jsName;
    } else {
      // 备选方案
      const nicknameMatch = html.match(/var\s+nickname\s*=\s*["']([^"']+)["']/i);
      if (nicknameMatch) {
        source = nicknameMatch[1].trim();
      }
    }

    // 提取发布时间
    let pubDate: string | null = null;
    const publishTimeMatch = html.match(/var\s+publish_time\s*=\s*["'](\d+)["']/i) ||
                             html.match(/"createTime"\s*:\s*(\d+)/i);
    if (publishTimeMatch) {
      const timestamp = parseInt(publishTimeMatch[1]);
      pubDate = new Date(timestamp * 1000).toISOString();
    }

    // 提取正文内容
    let content: string | null = null;
    const jsContent = $('#js_content');
    if (jsContent.length > 0) {
      // 清理一些不必要的元素
      jsContent.find('.rich_media_tool_area, .qr_code_pc_outer, #js_profile_qrcode').remove();
      content = cleanHtml($, jsContent);
    }

    if (!content) {
      const richMediaContent = $('.rich_media_content');
      if (richMediaContent.length > 0) {
        content = cleanHtml($, richMediaContent);
      }
    }

    return {
      content: content || null,
      metadata: { title, source, pubDate }
    };
  } catch (error) {
    console.error(`Scrape error for ${url}:`, error);
    throw error;
  }
}
