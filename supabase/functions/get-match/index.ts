import { db, hash, json, options, randomToken } from '../_shared/http.ts';
Deno.serve(async (request) => {
  const preflight = options(request); if (preflight) return preflight;
  try {
    const { token } = await request.json(); const client = db();
    const { data: user, error } = await client.from('entries').select('id,pillars,elements,notification_token_hash,notification_candidate_id,notification_score,notification_reason').eq('notification_token_hash', await hash(String(token ?? ''))).maybeSingle();
    if (error || !user || !user.notification_candidate_id) return json({ error: '결과 링크가 만료됐어요.' }, 404);
    const { data: candidate, error: candidateError } = await client.from('entries').select('id,x_handle,intro,pillars').eq('id', user.notification_candidate_id).eq('hidden', false).maybeSingle();
    if (candidateError || !candidate) return json({ error: '이 인연을 찾을 수 없어요.' }, 404);
    const accessToken = randomToken();
    const { error: updateError } = await client.from('entries').update({ notification_token_hash: null, notification_candidate_id: null, notification_score: null, notification_reason: null, access_token_hash: await hash(accessToken) }).eq('id', user.id);
    if (updateError) throw updateError;
    return json({
      entryId: user.id,
      accessToken,
      chart: { pillars: user.pillars, elements: user.elements, dayMaster: String(user.pillars.day).slice(0, 1) },
      match: { entryId: candidate.id, handle: candidate.x_handle, intro: candidate.intro, dayMaster: String(candidate.pillars.day).slice(0, 1), score: user.notification_score, reason: user.notification_reason },
    });
  } catch (error) { return json({ error: error instanceof Error ? error.message : '결과를 불러오지 못했어요.' }, 400); }
});
