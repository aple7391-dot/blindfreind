import { appUrl, db, hash, json, options, randomToken, sendEmail } from '../_shared/http.ts';
import { scoreMatch } from '../_shared/match.ts';
Deno.serve(async (request) => {
  const preflight = options(request); if (preflight) return preflight;
  if (request.headers.get('x-cron-secret') !== Deno.env.get('CRON_SECRET')) return json({ error: 'Unauthorized' }, 401);
  try {
    const client = db();
    const { error: expiryError } = await client.rpc('expire_old_entries'); if (expiryError) throw expiryError;
    const { data: users, error } = await client.from('entries').select('*').eq('email_verified', true).eq('hidden', false).gt('expires_at', new Date().toISOString()).limit(500);
    if (error) throw error;
    const { data: candidates, error: candidateError } = await client.from('entries').select('id,x_handle,intro,purpose,pillars,elements,mbti,tags,match_mbti,match_topics').eq('email_verified', true).eq('hidden', false).gt('expires_at', new Date().toISOString()).limit(500);
    if (candidateError) throw candidateError;
    let emailed = 0;
    for (const user of (users ?? []).filter((entry) => (entry.matched_entry_ids ?? []).length === 0)) {
      const scored = (candidates ?? []).filter((candidate) => candidate.id !== user.id && !(user.matched_entry_ids ?? []).includes(candidate.id)).map((candidate) => ({ candidate, result: scoreMatch(user, candidate, { matchMbti: Boolean(user.match_mbti || candidate.match_mbti), matchTopics: Boolean(user.match_topics || candidate.match_topics) }) })).filter(({ result }) => result.eligible).sort((a, b) => b.result.raw - a.result.raw);
      const selected = scored[0]; if (!selected) continue;
      const { data: recorded, error: recordError } = await client.rpc('record_entry_match', { p_entry_id: user.id, p_candidate_id: selected.candidate.id });
      if (recordError) throw recordError;
      if (!recorded) continue;
      const resultToken = randomToken(), deleteToken = randomToken();
      const { error: updateError } = await client.from('entries').update({
        notification_token_hash: await hash(resultToken), notification_candidate_id: selected.candidate.id,
        notification_score: selected.result.display, notification_reason: selected.result.reasons[0] ?? '서로의 기운이 편안하게 어울려요.',
        deletion_token_hash: await hash(deleteToken),
      }).eq('id', user.id);
      if (updateError) { await client.rpc('unrecord_entry_match', { p_entry_id: user.id, p_candidate_id: selected.candidate.id }); throw updateError; }
      const resultUrl = `${appUrl('/')}?result=${encodeURIComponent(resultToken)}`;
      const deleteUrl = `${appUrl('/')}?delete=${encodeURIComponent(deleteToken)}`;
      try {
        await sendEmail(user.email, `합 ${selected.result.display}점 트친이 도착했어요`, `<div style="font-family:Arial,sans-serif;background:#16141f;padding:36px;color:#f4efe6"><div style="max-width:480px;margin:auto;background:#f4efe6;color:#25212a;padding:32px"><p style="color:#9b7a4e;letter-spacing:.12em">오늘의 합 · 새로운 인연</p><h1 style="font-family:Georgia,serif">합 ${selected.result.display}점 트친이 도착했어요</h1><p>기운이 잘 맞는 대화 메이트를 찾아왔어요.</p><p><a href="${resultUrl}" style="display:inline-block;background:#e5c882;color:#241d23;padding:14px 22px;text-decoration:none">매칭 결과 보기</a></p><hr style="border:0;border-top:1px solid #ddd"><p style="font-size:12px;color:#777">등록한 정보를 삭제하려면 <a href="${deleteUrl}">여기를 눌러주세요</a>.</p></div></div>`);
      } catch (mailError) {
        await client.from('entries').update({ notification_token_hash: null, notification_candidate_id: null, notification_score: null, notification_reason: null, deletion_token_hash: user.deletion_token_hash }).eq('id', user.id);
        await client.rpc('unrecord_entry_match', { p_entry_id: user.id, p_candidate_id: selected.candidate.id });
        throw mailError;
      }
      emailed++;
    }
    return json({ processed: users?.length ?? 0, emailed });
  } catch (error) { return json({ error: error instanceof Error ? error.message : '재매칭에 실패했어요.' }, 500); }
});
