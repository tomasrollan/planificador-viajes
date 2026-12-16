// Utilidades compartidas por los módulos del Worker.
export function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}

export function foreign(req, url) {
  const origin = req.headers.get('origin');
  if (!origin) return false;
  let h = ''; try { h = new URL(origin).host; } catch {}
  return h !== url.host;
}
