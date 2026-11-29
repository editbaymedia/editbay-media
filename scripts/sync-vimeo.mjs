// Vimeo → works.json
// 비메오에서 "website" 태그가 붙은 영상만 골라 works.json 으로 저장해요.
// GitHub Actions 에서 자동으로 실행돼요 (.github/workflows/vimeo-sync.yml).
// 직접 실행: VIMEO_TOKEN=xxxx node scripts/sync-vimeo.mjs

import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

// 사이트에 올릴 영상에 붙이는 태그
export const SITE_TAG = 'website';

// 카테고리 태그 → 사이트에 보이는 이름 (영어 / 한국어)
// 비메오 영상에 아래 태그 중 하나를 붙이면 제목 아래에 그 이름이 떠요.
export const CATEGORIES = {
  ai:         { en: 'AI Video',       ko: 'AI 영상' },
  reels:      { en: 'Reels',          ko: '릴스' },
  realestate: { en: 'Real Estate',    ko: '부동산' },
  youtube:    { en: 'YouTube',        ko: '유튜브' },
  motion:     { en: 'Motion graphic', ko: '모션그래픽' },
  wedding:    { en: 'Wedding',        ko: '웨딩' },
  event:      { en: 'Event',          ko: '이벤트' },
};
const DEFAULT_CATEGORY = { en: 'Recent', ko: '최근 작업' };

// 카테고리 태그가 없으면 영상 제목으로 짐작해요 (예: "AI AD · Dental" → AI 영상)
const TITLE_HINTS = [
  [/\bai\b/i, 'ai'],
  [/real\s*estate/i, 'realestate'],
  [/reels|shorts/i, 'reels'],
  [/youtube/i, 'youtube'],
  [/motion/i, 'motion'],
  [/wedding/i, 'wedding'],
  [/event/i, 'event'],
];

const norm = (t) => String(t || '').toLowerCase().replace(/[\s_-]+/g, '');

export function toWork(video) {
  const tags = (video.tags || []).map((t) => norm(t.tag ?? t.name ?? t));
  const catKey = tags.find((t) => CATEGORIES[t])
    || TITLE_HINTS.find(([re]) => re.test(video.name || ''))?.[1];
  const cat = catKey ? CATEGORIES[catKey] : DEFAULT_CATEGORY;
  const id = String(video.uri || '').split('/').pop();
  // player_embed_url 에는 비공개(unlisted) 영상용 해시가 들어 있어요
  let src = video.player_embed_url || `https://player.vimeo.com/video/${id}`;
  src += (src.includes('?') ? '&' : '?') + 'title=0&byline=0&portrait=0&badge=0&dnt=1';
  return {
    id,
    title: video.name || 'New Work',
    src,
    wide: Number(video.width) > Number(video.height), // 가로 영상이면 16:9 칸
    category: cat,
    date: video.created_time || null,
  };
}

export async function fetchSiteVideos(token, fetchImpl = fetch) {
  const fields = 'uri,name,width,height,tags.tag,tags.name,player_embed_url,created_time,privacy.view,privacy.embed';
  let url = `https://api.vimeo.com/me/videos?per_page=100&sort=date&direction=desc&fields=${fields}`;
  const all = [];
  while (url) {
    const res = await fetchImpl(url, {
      headers: { Authorization: `bearer ${token}`, Accept: 'application/vnd.vimeo.*+json;version=3.4' },
    });
    if (!res.ok) throw new Error(`Vimeo API ${res.status}: ${await res.text()}`);
    const body = await res.json();
    all.push(...(body.data || []));
    url = body.paging?.next ? `https://api.vimeo.com${body.paging.next}` : null;
  }
  const tagged = all.filter((v) => (v.tags || []).some((t) => norm(t.tag ?? t.name ?? t) === SITE_TAG));
  // 나만 보기(자물쇠)이거나 퍼가기가 막힌 영상은 사이트에서 재생이 안 돼서 빼요
  return tagged.filter((v) => {
    const blocked = v.privacy?.view === 'nobody' || v.privacy?.embed === 'private';
    if (blocked) console.warn(`건너뜀 (비공개라 사이트에서 재생 안 됨): ${v.name}`);
    return !blocked;
  });
}

async function main() {
  const token = process.env.VIMEO_TOKEN;
  if (!token) throw new Error('VIMEO_TOKEN 이 없어요. GitHub 저장소 Settings → Secrets 에 넣어 주세요.');
  const root = new URL('..', import.meta.url);
  const videos = await fetchSiteVideos(token);
  const works = videos.map(toWork);

  // 비메오가 아닌 영상(예: 유튜브)은 scripts/extra-works.json 에 적어 두면 맨 뒤에 붙어요
  try {
    const extra = JSON.parse(await readFile(new URL('scripts/extra-works.json', root), 'utf8'));
    works.push(...extra);
  } catch (e) {
    if (e.code !== 'ENOENT') throw e;
  }

  await writeFile(new URL('works.json', root), JSON.stringify(works, null, 2) + '\n');
  console.log(`works.json: ${works.length}개 영상 (비메오 ${videos.length}개)`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((e) => { console.error(e.message); process.exit(1); });
}
