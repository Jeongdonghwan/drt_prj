import type { Metadata, Viewport } from 'next';
import './globals.css';
import { Header, Footer, StickyBar, JsonLd } from '../components/Common';
import Motion from '../components/Motion';
import Inquiry from '../components/Inquiry';
import { businessJsonLd } from '../lib/jsonld';
import { SITE_URL, BRAND } from '../lib/site';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `부산강아지분양 ${BRAND} 부산본점 | 강아지·고양이 분양 상담`, template: '%s' },
  description: '도로시펫 부산본점 강아지·고양이 분양. 방문 예약 1:1 상담, 동물병원 건강 확인, 계약서, 분양 후 사후관리, 홈딜리버리. 010-2236-8276.',
  robots: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 },
  alternates: { canonical: '/', types: { 'application/rss+xml': [{ url: '/rss.xml', title: `${BRAND} 분양 안내` }] } },
  icons: { icon: [{ url: '/favicon.ico', sizes: 'any' }, { url: '/icon.png', type: 'image/png', sizes: '192x192' }], apple: '/apple-touch-icon.png' },
  verification: { google: 'jryx94Ej6oz-QbibqGQPzK9SXe0nW5ODlMsWJRnqz40', other: { 'naver-site-verification': 'd453221276f377fd77f5205ba17151ae657a39d7' } },
};

export const viewport: Viewport = { themeColor: '#ffffff', width: 'device-width', initialScale: 1, interactiveWidget: 'resizes-content' }; // 키보드가 올라오면 화면 높이를 줄여 문의창이 키보드 위에 맞게

// WEBBLOG 빌드에만 싣는 스타일(글 표·사진·본 사이트 링크·목록 썸네일) — globals.css 를 건드리면 본 사이트 CSS 파일이 바뀌어서 여기 둔다
const WB_CSS = `.post-img{margin:8px 0 22px}.post-img img{width:100%;height:auto;border-radius:2px}
.post-table{overflow-x:auto;margin:4px 0 22px;max-width:760px}.post-table table{width:100%;border-collapse:collapse;font-size:.95rem}
.post-table th,.post-table td{padding:10px 12px;border-bottom:1px solid var(--line);text-align:left;vertical-align:top;line-height:1.6}
.post-table th{background:var(--gray);font-weight:700}.post-home{margin:30px 0 0}.post-home a{display:inline-flex;align-items:center;gap:8px;font-weight:700;color:var(--green-2)}
.page-top>.actions{margin:18px 0 6px}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <head>
        <link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css" />
      </head>
      <body>
        <JsonLd data={businessJsonLd()} />
        {process.env.WEBBLOG && <style dangerouslySetInnerHTML={{ __html: WB_CSS }} />}
        <Header />
        {children}
        <Footer />
        <StickyBar />
        {!process.env.WEBBLOG && <Inquiry />}{/* 블로그 도메인엔 /api/inquiry 가 없다 */}
        <Motion />
        <script dangerouslySetInnerHTML={{ __html: "document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href]');if(!a)return;var h=a.getAttribute('href')||'',k=h.indexOf('tel:')===0?'tel':h.indexOf('sms:')===0?'sms':/kakao/.test(h)?'kakao':'';if(k&&navigator.sendBeacon)navigator.sendBeacon('/_t?e='+k+'&p='+encodeURIComponent(location.pathname))},true)" }} />
      </body>
    </html>
  );
}
