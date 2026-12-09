#!/usr/bin/env bash
# 사용법: bash scripts/deploy_blog.sh https://dorothypets.co.kr https://blog.dorothypets.co.kr   (NO_PUSH=1 이면 빌드만, BUILD_DATE=YYYY-MM-DD 로 공개일 기준 바꿈, BLOG_MODIFIED=YYYY-MM-DD 는 글을 고친 날 사이트맵 lastmod)
# 서브도메인 블로그 빌드 → deploy-blog 브랜치. 글은 content/webblog/*.md (date 가 오늘(KST) 이하인 것만 나간다). 본 사이트 배포(GitHub Actions·deploy 브랜치)와 따로.
# 서버 갱신: cd /var/www/dorothypet_blog && git fetch -q --depth 1 origin deploy-blog && git reset -q --hard origin/deploy-blog
set -euo pipefail
MAIN=${1:?본 도메인 주소}; BLOG=${2:?블로그 주소}
cd "$(dirname "$0")/.."
WEBBLOG=1 python -I scripts/make_og.py   # public/og/blog-home·blog·blog-<slug>.jpg
rm -rf ./out
WEBBLOG=1 SITE_URL=$BLOG npx next build   # 키워드 페이지는 1쪽만 만들고 webblog_out.py 가 지운다
rm -rf ./out/blog/_   # 글이 없을 때 생기는 빈 자리
python -I scripts/webblog_out.py out "$MAIN" "$BLOG"
python -I scripts/rss_posts.py out
grep -q "$BLOG/blog/" out/sitemap.xml || { echo "sitemap에 블로그 주소가 없음"; exit 1; }
[ "${NO_PUSH:-}" = 1 ] && { echo "NO_PUSH=1 — 올리지 않음"; exit 0; }
REMOTE=$(git remote get-url origin)
cd out
git init -q -b deploy-blog && git add -A
git -c user.name="$(git -C .. config user.name)" -c user.email="$(git -C .. config user.email)" commit -q -m "deploy-blog: $(date +%F)"
git push -q -f "$REMOTE" deploy-blog
rm -rf ./.git
echo "deploy-blog 브랜치 갱신 완료: 글 $(ls blog | grep -v index | wc -l)편"
