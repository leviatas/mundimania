#!/usr/bin/env bash
# Instala / actualiza Mundimanía en una Raspberry Pi (64 bits) y lo publica con Cloudflare Tunnel.
# Uso (en la Raspberry):
#   curl -fsSL https://raw.githubusercontent.com/leviatas/mundimania/main/scripts/deploy-raspberry.sh | bash
# o, si ya clonaste el repo:
#   ./scripts/deploy-raspberry.sh
set -euo pipefail

REPO_URL="${REPO_URL:-https://github.com/leviatas/mundimania.git}"
BRANCH="${BRANCH:-main}"
APP_DIR="${APP_DIR:-$HOME/mundimania}"

say() { printf '\n\033[1;35m▶ %s\033[0m\n' "$*"; }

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
if ! grep -q '^CLOUDFLARE_TUNNEL_TOKEN=.\+' .env; then
  echo
  echo "Pegá el token del túnel de Cloudflare (Zero Trust > Networks > Tunnels > tu túnel > Docker)."
  echo "Dejalo vacío para levantar solo en la red local."
  read -r -p "Token: " TOKEN </dev/tty || TOKEN=""
  if [ -n "$TOKEN" ]; then
    sed -i "s|^CLOUDFLARE_TUNNEL_TOKEN=.*|CLOUDFLARE_TUNNEL_TOKEN=$TOKEN|" .env
  fi
fi

# 4) Levantar
PROFILE=""
grep -q '^CLOUDFLARE_TUNNEL_TOKEN=.\+' .env && PROFILE="--profile tunnel"
say "Construyendo y levantando contenedores (la primera vez tarda unos minutos en la Raspberry)…"
$DOCKER compose $PROFILE up -d --build
$DOCKER image prune -f >/dev/null

PORT=$(grep -E '^WEB_PORT=' .env | cut -d= -f2); PORT=${PORT:-8080}
IP=$(hostname -I 2>/dev/null | awk '{print $1}')
say "¡Listo!"
echo "  Red local:   http://${IP:-localhost}:$PORT"
[ -n "$PROFILE" ] && echo "  Público:     el hostname que configuraste en el túnel de Cloudflare"
echo "  Logs:        cd $APP_DIR && $DOCKER compose logs -f"
