// Lingua dal paese di chi visita (geolocalizzazione di Netlify): scrive il codice del paese in <html data-geo="..">,
// lo script in testa alla pagina sceglie italiano per Italia, San Marino e Vaticano e inglese per il resto del mondo.
// Senza questa funzione (anteprima locale, altri hosting) la pagina usa il fuso orario del dispositivo.
export default async (request, context) => {
  const res = await context.next();
  if (!(res.headers.get('content-type') || '').includes('text/html')) return res;
  const cc = String(context.geo?.country?.code || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 2);
  if (!cc) return res;
  const html = (await res.text()).replace('<html lang="it">', `<html lang="it" data-geo="${cc}">`);
  const headers = new Headers(res.headers);
  headers.delete('content-length');
  headers.set('cache-control', 'public, max-age=0, must-revalidate');
  return new Response(html, { status: res.status, headers });
};

export const config = { path: ['/', '/index.html'] };
