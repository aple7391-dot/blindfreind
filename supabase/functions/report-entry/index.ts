import { db, hash, json, options } from '../_shared/http.ts';
Deno.serve(async (request) => {
  const preflight = options(request); if (preflight) return preflight;
  try {
    const { entryId, accessToken, targetId, reason } = await request.json();
    if (!String(reason ?? '').trim() || String(reason).length > 300 || entryId === targetId) return json({ error: '신고 내용을 확인해 주세요.' }, 400);
    const client = db();
    const { data: reporter, error } = await client.from('entries').select('id,access_token_hash').eq('id', entryId).maybeSingle();
    if (error || !reporter || reporter.access_token_hash !== await hash(String(accessToken))) return json({ error: '등록 정보가 확인되지 않아요.' }, 401);
    const { error: reportError } = await client.from('reports').insert({ reporter_id: entryId, target_id: targetId, reason: String(reason).trim() });
    if (reportError?.code === '23505') return json({ error: '이미 신고한 계정이에요.' }, 409);
    if (reportError) throw reportError;
    return json({ reported: true });
  } catch (error) { return json({ error: error instanceof Error ? error.message : '신고를 접수하지 못했어요.' }, 400); }
});
