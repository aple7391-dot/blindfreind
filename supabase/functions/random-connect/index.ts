import { appUrl, db, hash, json, options, sendEmail } from '../_shared/http.ts';
import { serverChart } from '../_shared/saju.ts';

const purposes = ['친구', '연애상담 메이트', '덕질 메이트', '랜덤 인맥'];
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!);

Deno.serve(async (request) => {
  const preflight = options(request);
  if (preflight) return preflight;
  if (request.method !== 'POST') return json({ error: 'POST 요청만 지원합니다.' }, 405);
  try {
    const input = await request.json();
    const platform = input.platform === 'x' || input.platform === 'instagram' ? input.platform : null;
    const handle = typeof input.handle === 'string' ? input.handle.trim().replace(/^@/, '') : '';
    const email = typeof input.email === 'string' ? input.email.trim() : '';
    const purpose = typeof input.purpose === 'string' && purposes.includes(input.purpose) ? input.purpose : null;
    if (!platform || !purpose || input.consent !== true || !/^[A-Za-z0-9._]{1,30}$/.test(handle) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return json({ error: '입력 정보와 상호 전달 동의를 확인해 주세요.' }, 400);
    }
    const birth = input.birth;
    const chart = serverChart(birth);
    const pepper = Deno.env.get('BIRTH_HASH_PEPPER');
    if (!pepper) throw new Error('BIRTH_HASH_PEPPER 설정이 필요합니다.');
    const birthHash = await hash(JSON.stringify(birth), pepper);
    const client = db();
    const { data: inserted, error: insertError } = await client.from('connection_requests').insert({
      platform, social_handle: handle, email, purpose, birth_hash: birthHash,
      pillars: chart.pillars, elements: chart.elements,
      mbti: typeof input.mbti === 'string' ? input.mbti : null,
      gender: typeof input.gender === 'string' ? input.gender : null,
    }).select('id').single();
    if (insertError) throw insertError;

    const { data: candidateId, error: matchError } = await client.rpc('pair_pending_connection', { p_request_id: inserted.id });
    if (matchError) throw matchError;
    if (!candidateId) return json({ matched: false, message: '신청이 저장됐어요.' });

    const { data: peers, error: peerError } = await client.from('connection_requests')
      .select('id,platform,social_handle,email').in('id', [inserted.id, candidateId]);
    if (peerError || !peers || peers.length !== 2) throw peerError ?? new Error('매칭 정보를 확인하지 못했어요.');
    const [first, second] = peers;
    const profileUrl = (person: typeof first) => person.platform === 'x'
      ? `https://x.com/${encodeURIComponent(person.social_handle)}`
      : `https://www.instagram.com/${encodeURIComponent(person.social_handle)}/`;
    const makeHtml = (peer: typeof first) => `<p>서로 랜덤 연결을 신청해 연결됐어요.</p><p>상대 아이디: <a href="${profileUrl(peer)}">@${escapeHtml(peer.social_handle)}</a></p><p>원하는 경우 링크에서 직접 인사를 건네 보세요.</p><p><a href="${appUrl('/')} ">블라인드 친구 만들기</a></p>`;
    await Promise.all([
      sendEmail(first.email, '블라인드 친구 만들기 · 랜덤 연결', makeHtml(second)),
      sendEmail(second.email, '블라인드 친구 만들기 · 랜덤 연결', makeHtml(first)),
    ]);
    return json({ matched: true, message: '서로 연결됐어요. 두 분께 이메일을 보냈습니다.' });
  } catch (error) {
    console.error('random-connect failed', error);
    return json({ error: error instanceof Error ? error.message : '신청을 처리하지 못했어요.' }, 500);
  }
});
