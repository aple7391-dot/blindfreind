import { publicProfileJson, readPublicProfile, shareBlurb, shareTags, shareTitle, stemFromLabel } from '../src/lib/sharePost.mjs';

const esc = (value) => String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));

export default function handler(request, response) {
  const url = new URL(request.url, `https://${request.headers.host || 'blindfreind.vercel.app'}`);
  const id = (url.searchParams.get('id') || '').replace(/[^a-zA-Z0-9-]/g, '').slice(0, 40);
  const profileRaw = url.searchParams.get('profile') || '';
  const profile = readPublicProfile(profileRaw);
  const dayMaster = profile.dayMaster || stemFromLabel(url.searchParams.get('stem') || url.searchParams.get('day') || '');
  const zodiac = profile.zodiac || (url.searchParams.get('zodiac') || '').replace(/[<>]/g, '').trim().slice(0, 12);
  const mbti = profile.mbti || (url.searchParams.get('mbti') || '');
  const genres = profile.interests.length ? profile.interests : shareTags(url.searchParams.getAll('tag')).map((tag) => tag.replace(/^#/, ''));
  const interests = [...genres, ...profile.relations.filter((r) => !genres.includes(r))].slice(0, 5);
  const imageQuery = new URLSearchParams();
  if (dayMaster) imageQuery.set('stem', dayMaster);
  if (zodiac) imageQuery.set('zodiac', zodiac);
  if (mbti) imageQuery.set('mbti', mbti);
  if (profile.yong) imageQuery.set('yong', profile.yong);
  for (const tag of interests) imageQuery.append('tag', tag);
  if (profile.title) imageQuery.set('title', profile.title);
  const image = `${url.origin}/api/og?${imageQuery}`;
  const title = shareTitle(dayMaster, interests, profile.title);
  const description = shareBlurb({ dayMaster, zodiac, mbti, interests, yong: profile.yong });
  const safeProfile = publicProfileJson(profileRaw);
  const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(title)}</title><meta name="description" content="${esc(description)}"><meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:image" content="${esc(image)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(description)}"><meta name="twitter:image" content="${esc(image)}"></head><body><p>잠시만 기다려 주세요.</p><script>location.replace(${JSON.stringify(`/?c=${encodeURIComponent(id)}&profile=${encodeURIComponent(safeProfile)}`)})</script></body></html>`;
  response.statusCode = 200;
  response.setHeader('Content-Type', 'text/html; charset=utf-8');
  response.setHeader('Cache-Control', 'public, max-age=0, s-maxage=300, stale-while-revalidate=3600');
  response.end(html);
}
