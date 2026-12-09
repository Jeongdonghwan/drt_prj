import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getPosts, getPost, postPath, postEncPath, postImage, type Block, type Post } from '../../../lib/blog';
import { BRAND, BUSINESS, CONTACT, SITE_URL, tel } from '../../../lib/site';
import { breadcrumbJsonLd, pageListJsonLd } from '../../../lib/jsonld';
import { Actions, IconArrow, IconPhone, JsonLd, SectionHead } from '../../../components/Common';

// WEBBLOG=1(blog.dorothypets.co.kr): title 에 상호를 붙이지 않고(36~40자 그대로), 대표 사진은 make_og.py 의 /og/blog-<slug>.jpg
const WB = !!process.env.WEBBLOG;
const imgOf = (p: Post) => (WB ? `/og/blog-${p.slug}.jpg` : postImage(p));

export const dynamicParams = false;
export function generateStaticParams() {
  return getPosts().map((p) => ({ slug: p.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const p = getPost(params.slug);
  if (!p) return { robots: { index: false } };
  const url = postEncPath(p);
  const title = WB ? p.title : `${p.title} | ${BRAND}`;
  const image = WB ? { url: imgOf(p), width: 1200, height: 630, alt: p.title } : postImage(p);
  return { title, description: p.description, alternates: { canonical: url, ...(WB ? { types: { 'application/rss+xml': [{ url: '/rss.xml', title: `${BRAND} 블로그` }] } } : {}) },
    openGraph: { type: 'article', siteName: BRAND, locale: 'ko_KR', title, description: p.description, url, publishedTime: p.date, images: [image] },
    twitter: { card: 'summary_large_image', title, description: p.description, images: [imgOf(p)] } };
}

// 문단 안 내부 링크 `[글자](/경로/)` 만 링크로 (그 외 마크다운은 쓰지 않는다)
function rich(t: string) {
  const parts = t.split(/(\[[^\]]+\]\(\/[^)]*\))/g);
  return parts.map((s, i) => { const m = s.match(/^\[([^\]]+)\]\((\/[^)]*)\)$/); return m ? <Link key={i} href={m[2]}>{m[1]}</Link> : s; });
}

// WEBBLOG 글 본문: 문단·불릿·표·사진을 쓴 순서대로 (블로그 밖 경로 링크는 webblog_out.py 가 본 도메인 주소로 바꾼다)
const block = (b: Block, i: number) =>
  b.k === 'p' ? <p key={i}>{rich(b.t)}</p>
  : b.k === 'ul' ? <ul key={i} className="post-ul">{b.items.map((t) => <li key={t}>{rich(t)}</li>)}</ul>
  : b.k === 'img' ? <figure key={i} className="post-img"><img src={b.src} alt={b.alt} loading="lazy" /></figure>
  : <div key={i} className="post-table"><table><thead><tr>{b.rows[0].map((c, k) => <th key={k}>{rich(c)}</th>)}</tr></thead><tbody>{b.rows.slice(1).map((r, j) => <tr key={j}>{r.map((c, k) => <td key={k}>{rich(c)}</td>)}</tr>)}</tbody></table></div>;

export default function PostPage({ params }: { params: { slug: string } }) {
  const p = getPost(params.slug);
  if (!p) notFound();
  const all = getPosts(), at = all.indexOf(p);
  const others = [...all.slice(at + 1), ...all.slice(0, at)].slice(0, 6);
  const path = postEncPath(p);
  return (
    <main>
      <JsonLd data={[
        { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: p.title, description: p.description, datePublished: p.date, dateModified: p.date,
          mainEntityOfPage: `${SITE_URL}${path}`, image: `${SITE_URL}${imgOf(p)}`,
          author: { '@type': 'Organization', name: BUSINESS.name }, publisher: { '@type': 'Organization', name: BUSINESS.name } },
        breadcrumbJsonLd([{ name: '홈', path: '/' }, { name: '분양 가이드', path: '/blog/' }, { name: p.title, path }]),
        pageListJsonLd(`${BRAND} ${WB ? '블로그' : '분양 가이드'} 다른 글`, others.map((x) => ({ name: x.title, path: postEncPath(x), image: imgOf(x) }))),
      ]} />
      <div className="wrap content page-top">
        <nav className="crumbs" aria-label="경로"><Link href="/">홈</Link><span>/</span><Link href="/blog/">분양 가이드</Link></nav>
        {WB ? <p className="hero-label dark"><time dateTime={p.date}>{p.date.replace(/-/g, '.')}</time> · {BUSINESS.name}</p>
          : <p className="hero-label dark">{p.date.replace(/-/g, '.')}</p>}
        <h1 className="page-title">{p.title}</h1>
        <p className="prose-p">{p.description}</p>
        {WB ? <div className="actions"><a className="btn-primary" href={tel}><IconPhone /><span>분양 상담 {CONTACT.phone}</span></a></div>
          : <figure className="post-fig"><img src={postImage(p)} alt={`${p.keyword} — ${BUSINESS.name} 분양 아이 사진`} /></figure>}
        <article className="prose">
          {p.sections.map((x, i) => (
            <section key={x.h} className="sec">
              <SectionHead no={String(i + 1).padStart(2, '0')} title={x.h} />
              {WB ? x.blocks.map(block) : <>
                {x.p.map((t) => <p key={t}>{rich(t)}</p>)}
                {x.list.length > 0 && <ul className="post-ul">{x.list.map((t) => <li key={t}>{rich(t)}</li>)}</ul>}
              </>}
            </section>
          ))}
        </article>
        {WB && <p className="post-home"><Link href="/">{BUSINESS.name} 본 사이트에서 견종별 분양·홈딜리버리 보기 <IconArrow /></Link></p>}
        {others.length > 0 && (
          <section className="sec related">
            <div><h3>{WB ? '다른 글' : '다른 분양 가이드'}</h3><ul>{others.map((x) => <li key={x.slug}><Link href={postPath(x)}>{x.title}<IconArrow /></Link></li>)}</ul></div>
          </section>
        )}
      </div>
      <section className="closing">
        <div className="wrap" data-reveal>
          <h2>궁금한 아이가 있으면 방문 예약부터</h2>
          <p>전화 {CONTACT.phone}로 예약하면 {BUSINESS.name}에서 1:1로 상담합니다. 건강 확인은 동물병원에서 직접 하고, 계약서와 사후관리까지 안내합니다.</p>
          <Actions />
        </div>
      </section>
    </main>
  );
}
