import { appUrl, db, hash, json, options, randomToken, sendEmail } from '../_shared/http.ts';
import { serverChart } from '../_shared/saju.ts';

Deno.serve(async (request) => {
  const preflight = options(request); if (preflight) return preflight;
  if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  try {
    const body = await request.json();
    const handle = String(body.handle ?? '').replace(/^@/, ''); const email = String(body.email ?? '').trim().toLowerCase();
    const intro = String(body.intro ?? '').slice(0, 40); const purpose = String(body.purpose ?? ''); const tags = Array.isArray(body.tags) ? body.tags.slice(0, 5).map(String) : [];
    if (!/^[A-Za-z0-9_]{1,15}$/.test(handle) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: 'X 아이디와 이메일을 확인해 주세요.' }, 400);
    if (!['친구','연애상담 메이트','덕질 메이트','그냥 수다'].includes(purpose) || (body.matchMbti && !/^(ISTJ|ISFJ|INFJ|INTJ|ISTP|ISFP|INFP|INTP|ESTP|ESFP|ENFP|ENTP|ESTJ|ESFJ|ENFJ|ENTJ)$/.test(String(body.mbti)))) return json({ error: '입력 내용을 확인해 주세요.' }, 400);
    const birth = body.birth as { year: number; month: number; day: number; calendar: 'solar' | 'lunar'; leapMonth?: boolean; hour?: number | null };
    const chart = serverChart(birth);
    const accessToken = randomToken(), verifyToken = randomToken(), deleteToken = randomToken();
    const pepper = Deno.env.get('BIRTH_HASH_PEPPER'); if (!pepper) throw new Error('BIRTH_HASH_PEPPER 설정이 필요합니다.');
    const birthValue = `${birth.calendar}:${birth.year}-${birth.month}-${birth.day}:${birth.leapMonth ? 'leap' : 'normal'}:${birth.hour ?? 'unknown'}`;
    const client = db();
    const { data: entry, error } = await client.from('entries').insert({
      x_handle: handle, birth_hash: await hash(birthValue, pepper), pillars: chart.pillars, elements: chart.elements,
      mbti: body.mbti || null, match_mbti: Boolean(body.matchMbti), tags, match_topics: Boolean(body.matchTopics),
      purpose, intro, email, email_verified: false, access_token_hash: await hash(accessToken),
      verification_token_hash: await hash(verifyToken), verification_expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      deletion_token_hash: await hash(deleteToken), expires_at: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(),
    }).select('id').single();
    if (error) {
      if (error.code === '23505') return json({ error: '이미 등록된 X 아이디예요.' }, 409);
      throw error;
    }
    const verifyUrl = `${appUrl('/')}?verify=${encodeURIComponent(verifyToken)}&entry=${encodeURIComponent(entry.id)}&access=${encodeURIComponent(accessToken)}`;
    const deleteUrl = `${appUrl('/')}?delete=${encodeURIComponent(deleteToken)}`;
    try {
      await sendEmail(email, '오늘의 합 — 이메일을 인증해 주세요', `<div style="font-family:Arial,sans-serif;background:#16141f;padding:36px;color:#f4efe6"><div style="max-width:480px;margin:auto;background:#f4efe6;color:#25212a;padding:32px"><p style="color:#9b7a4e;letter-spacing:.12em">오늘의 합 · 이메일 확인</p><h1 style="font-family:Georgia,serif">인연을 이어볼까요?</h1><p>이메일 주소를 확인하면 오늘의 합 대기열에 등록돼요.</p><p><a href="${verifyUrl}" style="display:inline-block;background:#e5c882;color:#241d23;padding:14px 22px;text-decoration:none">이메일 인증하기</a></p><hr style="border:0;border-top:1px solid #ddd"><p style="font-size:12px;color:#777">등록한 정보를 삭제하려면 <a href="${deleteUrl}">여기를 눌러주세요</a>. 생년월일은 메일에 포함되지 않습니다.</p></div></div>`);
    } catch (mailError) {
      await client.from('entries').delete().eq('id', entry.id);
      throw mailError;
    }
    // Response intentionally contains no birth date; birth_hash and computed pillars remain server-only.
    return json({ entryId: entry.id, accessToken, chart });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : '등록하지 못했어요.' }, 400);
  }
});
