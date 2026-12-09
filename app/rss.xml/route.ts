// RSS 2.0 — 사이트맵과 같은 페이지(매장). 서치어드바이저 RSS 제출용
import { STORE_PAGES, storeEncPath } from '../../lib/data';
import { getPosts, postEncPath } from '../../lib/blog';
import { composeStore } from '../../lib/compose-store';
import { SITE_URL, BRAND } from '../../lib/site';

export const dynamic = 'force-static';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// 키워드 페이지 항목에는 pubDate 를 넣지 않는다 — 빌드 시각을 찍으면 매번 수천 건이 '방금 발행'으로 나간다. 발행 시각은 실제 날짜가 있는 블로그 글만.
export function GET() {
  const date = new Date().toUTCString();
  const item = (title: string, description: string, path: string) => {
    const url = `${SITE_URL}${path}`;
    return `<item><title>${esc(title)}</title><link>${url}</link><description>${esc(description)}</description><guid isPermaLink="true">${url}</guid></item>`;
  };
  const items = (process.env.WEBBLOG ? [] : STORE_PAGES).map((p) => { const c = composeStore(p); return item(c.title, c.description, storeEncPath(p)); });
  const posts = getPosts().map((p) => { const url = `${SITE_URL}${postEncPath(p)}`; return `<item><title>${esc(p.title)}</title><link>${url}</link><description>${esc(p.description)}</description><pubDate>${new Date(p.date + 'T06:00:00+09:00').toUTCString()}</pubDate><guid isPermaLink="true">${url}</guid></item>`; });
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>${esc(BRAND)} ${process.env.WEBBLOG ? '블로그' : '분양 안내'}</title><link>${SITE_URL}/</link><description>${esc(BRAND)} 부산본점 강아지·고양이 분양 안내</description><language>ko</language><lastBuildDate>${date}</lastBuildDate>
${[...posts, ...items].join('\n')}
</channel></rss>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
}
