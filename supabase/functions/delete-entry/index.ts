import { db, hash, json, options } from '../_shared/http.ts';
Deno.serve(async (request) => {
  const preflight = options(request); if (preflight) return preflight;
  try {
    const { token } = await request.json(); if (!token) return json({ error: '삭제 링크가 올바르지 않아요.' }, 400);
    const { data, error } = await db().from('entries').delete().eq('deletion_token_hash', await hash(String(token))).select('id').maybeSingle();
    if (error) throw error;
    if (!data) return json({ error: '이미 삭제됐거나 링크가 올바르지 않아요.' }, 404);
    return json({ deleted: true });
  } catch (error) { return json({ error: error instanceof Error ? error.message : '삭제하지 못했어요.' }, 400); }
});
