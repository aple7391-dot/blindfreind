const esc = (value) => value.replace(/[&<>"']/g, (char) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));

module.exports = function handler(request, response) {
  const url = new URL(request.url, `https://${request.headers.host || 'blindfreind.vercel.app'}`);
  const id = (url.searchParams.get('id') || '').replace(/[^a-zA-Z0-9-]/g, '').slice(0, 40);
  const name = esc(url.searchParams.get('name') || '촉촉한 봄비');
  const day = esc(url.searchParams.get('day') || '계수');
  const zodiac = esc(url.searchParams.get('zodiac') || '물고기자리');
  const mbti = esc(url.searchParams.get('mbti') || 'INFP');
  const profile = url.searchParams.get('profile') || '';
  const image = `${url.origin}/api/og?${new URLSearchParams({name,day,zodiac,mbti})}`;
  const title = `${name} · 블라인드 친구 만들기`;
  const description = '나와 맞는 친구를 찾고 싶어!';
  const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${title}</title><meta name="description" content="${description}"><meta property="og:type" content="website"><meta property="og:title" content="${title}"><meta property="og:description" content="${description}"><meta property="og:image" content="${image}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${title}"><meta name="twitter:image" content="${image}"></head><body><p>잠시만 기다려 주세요.</p><script>location.replace('/?c=${encodeURIComponent(id)}&profile=${encodeURIComponent(profile)}')</script></body></html>`;
  response.statusCode = 200;
  response.setHeader('Content-Type', 'text/html; charset=utf-8');
  response.setHeader('Cache-Control', 'public, max-age=0, s-maxage=300, stale-while-revalidate=3600');
  response.end(html);
};
