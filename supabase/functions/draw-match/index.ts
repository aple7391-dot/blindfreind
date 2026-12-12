import { db, hash, json, options } from '../_shared/http.ts';
import { scoreMatch } from '../_shared/match.ts';
Deno.serve(async (request) => {
  const preflight = options(request); if (preflight) return preflight;
  try {
    const { entryId, accessToken, sharedBonus } = await request.json();
    const client = db(); const { data: user, error } = await client.from('entries').select('*').eq('id', entryId).maybeSingle();
    if (error || !user || user.access_token_hash !== await hash(String(accessToken))) return json({ error: '등록한 기기에서 다시 시도해 주세요.' }, 401);
    if (!user.email_verified) return json({ error: '먼저 이메일 인증을 완료해 주세요.' }, 403);
    const { data: quotaGranted, error: quotaError } = await client.rpc('consume_entry_draw', { p_entry_id: user.id, p_shared_bonus: Boolean(sharedBonus) });
    if (quotaError) throw quotaError;
    if (!quotaGranted) return json({ error: sharedBonus ? '오늘 공유 추가 뽑기를 이미 사용했어요.' : '오늘의 뽑기를 이미 사용했어요.' }, 429);
    const { data: candidates, error: candidatesError } = await client.from('entries').select('id,x_handle,intro,purpose,pillars,elements,mbti,tags,match_mbti,match_topics,matched_entry_ids')
      .eq('email_verified', true).eq('hidden', false).gt('expires_at', new Date().toISOString()).neq('id', user.id).limit(500);
    if (candidatesError) throw candidatesError;
    const scored = (candidates ?? []).filter((candidate) => !(user.matched_entry_ids ?? []).includes(candidate.id)).map((candidate) => {
      const options = { matchMbti: Boolean(user.match_mbti || candidate.match_mbti), matchTopics: Boolean(user.match_topics || candidate.match_topics) };
      return { candidate, result: scoreMatch({ ...user, pillars: user.pillars, elements: user.elements }, candidate, options) };
    }).filter(({ result }) => result.eligible)
      .sort((a, b) => b.result.raw - a.result.raw);
    let selected: (typeof scored)[number] | undefined;
    for (const option of scored) {
      const { data: recorded, error: recordError } = await client.rpc('record_entry_match', { p_entry_id: user.id, p_candidate_id: option.candidate.id });
      if (recordError) throw recordError;
      if (recorded) { selected = option; break; }
    }
    if (!selected) return json({ match: null, queued: true });
    const dayMaster = String(selected.candidate.pillars.day).slice(0, 1);
    // Deliberately omit birth date and raw matching score from all public responses.
    return json({ match: { entryId: selected.candidate.id, handle: selected.candidate.x_handle, intro: selected.candidate.intro, dayMaster, score: selected.result.display, reason: selected.result.reasons[0] ?? '서로의 기운이 편안하게 어울려요.' } });
  } catch (error) { return json({ error: error instanceof Error ? error.message : '뽑기에 실패했어요.' }, 400); }
});
