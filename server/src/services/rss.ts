import Parser from "rss-parser";

export interface RSSArticle {
  title: string;
  link: string;
  content?: string;
  contentSnippet?: string;
  pubDate?: string;
  creator?: string;
}

const parser = new Parser({
  customFields: {
    item: ["content:encoded", "dc:creator"],
  },
});

export async function parseRSS(url: string): Promise<RSSArticle[]> {
  try {
    const feed = await parser.parseURL(url);
    return feed.items.map((item) => ({
      title: item.title || "无标题",
      link: item.link || "",
      content: item["content:encoded"] || item.content || item.contentSnippet,
      contentSnippet: item.contentSnippet,
      pubDate: item.pubDate || item.isoDate,
      creator: item["dc:creator"] || item.creator,
    }));
  } catch (error) {
    console.error(`解析 RSS 失败: ${url}`, error);
    return [];
  }
}

// 解析 WeWe RSS 的 JSON 格式
export async function parseWeWeJSON(url: string): Promise<RSSArticle[]> {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const data = await response.json();
    
    // WeWe RSS JSON 格式 (JSON Feed 规范)
    if (data.items && Array.isArray(data.items)) {
      return data.items.map((item: {
        title?: string;
        url?: string;
        content_html?: string;
        date_published?: string;
        date_modified?: string;
        author?: { name: string };
        authors?: { name: string }[];
      }) => ({
        title: item.title || "无标题",
        link: item.url || "",
        content: item.content_html,
        pubDate: item.date_published || item.date_modified,
        creator: item.author?.name || item.authors?.[0]?.name,
      }));
    }
    
    return [];
  } catch (error) {
    console.error(`解析 WeWe JSON 失败: ${url}`, error);
    return [];
  }
}
