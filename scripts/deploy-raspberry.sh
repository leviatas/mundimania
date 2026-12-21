#!/usr/bin/env bash
# Instala / actualiza Mundimanía en una Raspberry Pi (64 bits) y lo publica con Cloudflare Tunnel.
# Uso (en la Raspberry):
#   curl -fsSL https://raw.githubusercontent.com/leviatas/mundimania/main/scripts/deploy-raspberry.sh | bash
# o, si ya clonaste el repo:
#   ./scripts/deploy-raspberry.sh
# También se puede pasar el token sin que lo pregunte:
#   curl -fsSL .../deploy-raspberry.sh | CLOUDFLARE_TUNNEL_TOKEN=eyJ... bash
set -euo pipefail

REPO_URL="${REPO_URL:-https://github.com/leviatas/mundimania.git}"
BRANCH="${BRANCH:-main}"
APP_DIR="${APP_DIR:-$HOME/mundimania}"

say() { printf '\n\033[1;35m▶ %s\033[0m\n' "$*"; }

# 0) Herramientas básicas
if ! command -v git >/dev/null 2>&1 || ! command -v curl >/dev/null 2>&1; then
  say "Instalando git y curl…"
  sudo apt-get update -qq && sudo apt-get install -y -qq git curl
fi

# 1) Docker
if ! command -v docker >/dev/null 2>&1; then
  say "Instalando Docker…"
  curl -fsSL https://get.docker.com | sh
  sudo usermod -aG docker "$USER" || true
  echo "Docker instalado. Si 'docker' pide sudo, cerrá sesión y volvé a entrar."
fi
DOCKER="docker"
docker info >/dev/null 2>&1 || DOCKER="sudo docker"

# 2) Código
if [ -d "$APP_DIR/.git" ]; then
  say "Actualizando código en $APP_DIR"
  # cambios hechos a mano en la Raspberry: se guardan aparte (no se pierden) para poder actualizar
  if [ -n "$(git -C "$APP_DIR" status --porcelain --untracked-files=no)" ]; then
    say "Hay archivos cambiados a mano en $APP_DIR: los guardo aparte con git stash"
    git -C "$APP_DIR" status --short --untracked-files=no
    git -C "$APP_DIR" stash push -m "deploy $(date '+%F %T'): cambios locales guardados"
    echo "  Para verlos:     git -C $APP_DIR stash show -p stash@{0}"
    echo "  Para recuperarlos: git -C $APP_DIR stash pop"
  fi
  git -C "$APP_DIR" fetch origin "$BRANCH"
  git -C "$APP_DIR" checkout "$BRANCH"
  git -C "$APP_DIR" pull --ff-only origin "$BRANCH"
else
  say "Clonando $REPO_URL en $APP_DIR"
  git clone --branch "$BRANCH" "$REPO_URL" "$APP_DIR"
fi
cd "$APP_DIR"

# 3) Configuración
if [ ! -f .env ]; then
  cp .env.example .env
  say "Creé .env a partir de .env.example"
fi
set_token() { sed -i "s|^CLOUDFLARE_TUNNEL_TOKEN=.*|CLOUDFLARE_TUNNEL_TOKEN=$1|" .env; }
if ! grep -q '^CLOUDFLARE_TUNNEL_TOKEN=.\+' .env; then
  if [ -n "${CLOUDFLARE_TUNNEL_TOKEN:-}" ]; then
    set_token "$CLOUDFLARE_TUNNEL_TOKEN"
    say "Token del túnel tomado de la variable CLOUDFLARE_TUNNEL_TOKEN"
  elif ( : </dev/tty ) 2>/dev/null; then
    echo
    echo "Pegá el token del túnel de Cloudflare (el texto largo después de --token)."
    echo "Dejalo vacío para levantar solo en la red local."
    TOKEN=""
    read -r -p "Token: " TOKEN </dev/tty || true
    TOKEN="$(printf '%s' "$TOKEN" | tr -d '[:space:]')"
    if [ -n "$TOKEN" ]; then set_token "$TOKEN"; fi
  else
    say "No pude preguntarte el token (no hay terminal interactiva)."
    echo "  Cargalo en $APP_DIR/.env (línea CLOUDFLARE_TUNNEL_TOKEN=) y volvé a correr este script."
  fi
fi

# 4) Levantar
PROFILE=""
if grep -q '^CLOUDFLARE_TUNNEL_TOKEN=.\+' .env; then PROFILE="--profile tunnel"; fi
say "Construyendo y levantando contenedores (la primera vez tarda unos minutos en la Raspberry)…"
# commit que se muestra junto a la versión, arriba en la página (va al .env porque sudo no pasa variables)
COMMIT="$(git rev-parse --short HEAD)"
if grep -q '^APP_COMMIT=' .env; then sed -i "s|^APP_COMMIT=.*|APP_COMMIT=$COMMIT|" .env; else echo "APP_COMMIT=$COMMIT" >> .env; fi
$DOCKER compose $PROFILE up -d --build
$DOCKER image prune -f >/dev/null

PORT=$(grep -E '^WEB_PORT=' .env | cut -d= -f2); PORT=${PORT:-8080}
IP=$(hostname -I 2>/dev/null | awk '{print $1}')
say "¡Listo!"
echo "  Red local:   http://${IP:-localhost}:$PORT"
if [ -n "$PROFILE" ]; then
  echo "  Público:     el hostname que configuraste en el túnel de Cloudflare"
else
  echo "  ⚠ Sin túnel: no hay CLOUDFLARE_TUNNEL_TOKEN en $APP_DIR/.env, así que no es público todavía."
fi
echo "  Logs:        cd $APP_DIR && $DOCKER compose $PROFILE logs -f"
