import { db, hash, json, options } from '../_shared/http.ts';
Deno.serve(async (request) => {
  const preflight = options(request); if (preflight) return preflight;
  try {
    const { token, entryId, accessToken } = await request.json();
    if (!token || !entryId || !accessToken) return json({ error: '인증 링크가 올바르지 않아요.' }, 400);
    const client = db();
    const { data: entry, error } = await client.from('entries').select('id, verification_token_hash, verification_expires_at, access_token_hash, pillars, elements, email_verified').eq('id', entryId).maybeSingle();
    if (error || !entry || entry.verification_token_hash !== await hash(String(token)) || entry.access_token_hash !== await hash(String(accessToken))) return json({ error: '인증 링크가 만료됐거나 올바르지 않아요.' }, 400);
    if (entry.verification_expires_at && new Date(entry.verification_expires_at).getTime() < Date.now()) return json({ error: '인증 링크가 만료됐어요. 다시 등록해 주세요.' }, 400);
    if (!entry.email_verified) {
      const { error: updateError } = await client.from('entries').update({ email_verified: true, verification_token_hash: null, verification_expires_at: null }).eq('id', entry.id);
      if (updateError) throw updateError;
    }
    return json({ verified: true, entryId: entry.id, accessToken, chart: { pillars: entry.pillars, elements: entry.elements, dayMaster: String((entry.pillars as Record<string, string>).day).slice(0, 1) } });
  } catch (error) { return json({ error: error instanceof Error ? error.message : '인증을 완료하지 못했어요.' }, 400); }
});
