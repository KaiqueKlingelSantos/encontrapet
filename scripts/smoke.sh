#!/usr/bin/env bash
# Teste de fumaça: liga o site compilado no runtime local da Cloudflare e confere páginas e API.
# Uso: npm run build && npm run db:local && bash scripts/smoke.sh
# Roda sem as ligações remotas (IA), então não exige login na Cloudflare.
set -u
PORT=${PORT:-4173}
BASE="http://localhost:$PORT"
CF_REMOTE_BINDINGS=false npx vite preview --port "$PORT" --strictPort > smoke.log 2>&1 &
PID=$!
trap 'kill $PID 2>/dev/null' EXIT
for _ in $(seq 1 60); do curl -fs -o /dev/null "$BASE/api/stats" && break; sleep 2; done

fail=0
check() { # caminho, status esperado, texto esperado (opcional)
  body=$(curl -s -w '\n%{http_code}' "$BASE$1"); code=${body##*$'\n'}; body=${body%$'\n'*}
  if [ "$code" != "$2" ] || { [ -n "${3:-}" ] && ! grep -q "$3" <<<"$body"; }; then echo "FALHOU $1 -> $code"; fail=1; else echo "ok     $1 -> $code"; fi
}
for page in / /animais /adocao /lojas /publicar /procurar /denunciar /meus-anuncios /anuncie /privacidade /termos /termo-adocao /admin; do
  check "$page" 200 "EncontraPet"
done
check /api/stats 200 '"active"'
check /api/listings 200 '"listings"'
check /api/shops 200
check /api/sponsors 200
check /api/listings/mine 401
check /animais/naoexiste 404 'Página não encontrada'
check /pagina-que-nao-existe 404 'Página não encontrada'
check /favicon.ico 200
check /manifest.webmanifest 200 'EncontraPet'
check /robots.txt 200 'Sitemap:'
check /sitemap.xml 200 '<urlset'
# Cabeçalhos de segurança aplicados pelo Worker.
curl -sI "$BASE/" | grep -qi '^x-frame-options: DENY' && echo "ok     cabeçalhos de segurança" || { echo "FALHOU cabeçalhos de segurança"; fail=1; }

# A CSP vale quando SITE_URL usa https (no CI, o valor de wrangler.jsonc).
curl -sI "$BASE/" | grep -qi '^content-security-policy:' && echo "ok     content-security-policy" || { echo "FALHOU content-security-policy"; fail=1; }

# Opcional: abre as páginas no Chromium (exige o pacote playwright).
if [ "${BROWSER_CHECK:-0}" = 1 ]; then node scripts/browser-check.mjs "$BASE" || fail=1; fi

if [ $fail != 0 ]; then echo "--- log do servidor"; tail -60 smoke.log; fi
exit $fail
