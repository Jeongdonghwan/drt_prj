import type { Metadata } from 'next';
import Link from 'next/link';
import { getPosts, postPath, postEncPath, postImage, type Post } from '../../lib/blog';
import { BRAND, BUSINESS } from '../../lib/site';
import { pageListJsonLd, breadcrumbJsonLd, ogMeta } from '../../lib/jsonld';
import { IconArrow, JsonLd } from '../../components/Common';

const TITLE = `분양 가이드 | 강아지·고양이 데려오기 전에 읽는 글 · ${BRAND}`;
const DESC = `${BUSINESS.name}가 정리한 분양 가이드. 분양 절차, 준비물, 첫 주 적응, 건강 확인, 견종별 성격과 관리처럼 데려오기 전에 자주 묻는 것들.`;
// WEBBLOG(blog.dorothypets.co.kr) 목록 title·description (seo-meta: 지역 + 검색어, 36~40자·72~80자), og 는 make_og.py 의 blog.jpg
const WB = !!process.env.WEBBLOG;
const WB_LIST = ['부산·창원·김해·양산·거제 강아지분양·고양이분양·강아지입양 | 도로시펫', '부산·김해·창원·진주·양산·거제·해운대·명지 강아지분양·고양이분양·고양이입양·애견샵·펫샵. 추가 비용 없는 분양 후 사후관리, 도로시펫'];
const wb = ogMeta(WB_LIST[0], WB_LIST[1], '/blog/', 'blog');
export const metadata: Metadata = WB
  ? { ...wb, alternates: { canonical: '/blog/', types: { 'application/rss+xml': [{ url: '/rss.xml', title: `${BRAND} 블로그` }] } } }
  : {
  title: TITLE, description: DESC, alternates: { canonical: '/blog/' },
  openGraph: { type: 'website', siteName: BRAND, locale: 'ko_KR', title: TITLE, description: DESC, url: '/blog/', images: ['/og/home.jpg?v=2'] },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESC, images: ['/og/home.jpg?v=2'] },
};
const imgOf = (p: Post) => (WB ? `/og/blog-${p.slug}.jpg` : postImage(p));

export default function Blog() {
  const posts = getPosts();
  return (
    <main>
      <div className="wrap content page-top">
        <JsonLd data={[breadcrumbJsonLd([{ name: '홈', path: '/' }, { name: '분양 가이드', path: '/blog/' }]), pageListJsonLd(`${BRAND} ${WB ? '블로그' : '분양 가이드'}`, posts.map((p) => ({ name: p.title, path: postEncPath(p), image: imgOf(p) })))]} />
        {WB ? <>
          <p className="hero-label dark">BLOG</p>
          <h1 className="page-title">{BRAND} 블로그 전체 글</h1>
          <p className="prose-p">부산과 김해·창원·양산·진주·거제 등 경남에서 강아지·고양이 분양을 알아보는 분께, {BUSINESS.name}이 상담에서 자주 받는 질문에 답합니다.</p>
        </> : <>
        <p className="hero-label dark">GUIDE</p>
        <h1 className="page-title">분양 가이드</h1>
        <p className="prose-p">강아지·고양이를 데려오기 전에 자주 묻는 것들을 {BUSINESS.name} 상담사가 정리했습니다. 절차·준비물·첫 주 적응·건강 확인·견종별 관리 순으로 읽으면 됩니다.</p>
        </>}
        <h2 className="area-h">최근 글</h2>
        <ul className="post-list">
          {posts.map((p) => (
            <li key={p.slug} data-reveal>
              <Link href={postPath(p)}>
                <img src={imgOf(p)} alt={WB ? p.keyword || p.title : p.keyword} loading="lazy" />
                <span><small>{p.date.replace(/-/g, '.')}</small><b>{p.title}</b><em>{p.description}</em></span>
                <IconArrow />
              </Link>
            </li>
          ))}
        </ul>
        <p className="prose-p"><Link href="/area/">전체 분양 안내</Link> · <Link href="/about/">{BUSINESS.name} 소개</Link></p>
      </div>
    </main>
  );
}
