#!/usr/bin/env bash
# Instala en la Raspberry el agente de GitHub Actions (self-hosted runner) de Mundimanía,
# en ~/agents/mundimania, como servicio que arranca solo. Con él, cada push a main
# ejecuta .github/workflows/deploy.yml y actualiza la app.
#
# Uso (en la Raspberry):
#   ~/mundimania/scripts/install-github-runner.sh
# Si tenés gh (GitHub CLI) logueado con 'gh auth login', pide el token de registro solo.
# Si no, te lo pide: GitHub → repo → Settings → Actions → Runners →
# "New self-hosted runner" → copiá el valor que aparece después de --token (dura 1 hora).
# También se puede pasar sin que lo pregunte: RUNNER_TOKEN=XXXX ./install-github-runner.sh
set -euo pipefail

REPO="${REPO:-leviatas/mundimania}"
AGENTS_DIR="${AGENTS_DIR:-$HOME/agents}"
RUNNER_DIR="$AGENTS_DIR/mundimania"
RUNNER_NAME="${RUNNER_NAME:-$(hostname)-mundimania}"
LABELS="mundimania,raspberry"

say() { printf '\n\033[1;35m▶ %s\033[0m\n' "$*"; }

case "$(uname -m)" in
  aarch64|arm64) ARCH=arm64 ;;
  armv7l|armv6l) ARCH=arm ;;
  x86_64|amd64) ARCH=x64 ;;
  *) echo "Arquitectura no soportada: $(uname -m)" >&2; exit 1 ;;
esac

# Docker sin sudo: el agente corre como servicio y no puede escribir contraseñas.
if ! docker info >/dev/null 2>&1; then
  say "Agregando $USER al grupo docker"
  sudo usermod -aG docker "$USER"
fi

if [ -f "$RUNNER_DIR/.runner" ]; then
  say "El agente ya está instalado en $RUNNER_DIR"
  (cd "$RUNNER_DIR" && sudo ./svc.sh status) || true
  echo "Para reinstalarlo: cd $RUNNER_DIR && sudo ./svc.sh stop && sudo ./svc.sh uninstall && ./config.sh remove"
  exit 0
fi

mkdir -p "$RUNNER_DIR"
cd "$RUNNER_DIR"

say "Descargando la última versión del agente de GitHub Actions ($ARCH)…"
# github.com/.../releases/latest redirige a .../tag/vX.Y.Z: de ahí sale la versión
LATEST_URL=$(curl -fsSL -o /dev/null -w '%{url_effective}' https://github.com/actions/runner/releases/latest || true)
VERSION="${LATEST_URL##*/v}"
case "$VERSION" in [0-9]*.[0-9]*) ;; *) VERSION="" ;; esac
if [ -z "$VERSION" ]; then
  # plan B: la API (se lee entera antes de buscar, para no cortarle la salida a curl)
  JSON=$(curl -fsSL https://api.github.com/repos/actions/runner/releases/latest || true)
  VERSION=$(printf '%s' "$JSON" | sed -nE '/"tag_name"/{s/.*"tag_name": *"v([^"]+)".*/\1/p;q}')
fi
[ -n "$VERSION" ] || { echo "No pude averiguar la versión del agente" >&2; exit 1; }
curl -fsSL -o runner.tar.gz "https://github.com/actions/runner/releases/download/v$VERSION/actions-runner-linux-$ARCH-$VERSION.tar.gz"
tar xzf runner.tar.gz && rm runner.tar.gz
sudo ./bin/installdependencies.sh >/dev/null || true

TOKEN="${RUNNER_TOKEN:-}"
# Con gh (GitHub CLI) logueado, el token se pide solo, sin entrar a la web.
if [ -z "$TOKEN" ] && command -v gh >/dev/null 2>&1 && gh auth status >/dev/null 2>&1; then
  say "Pidiendo el token de registro con gh…"
  TOKEN="$(gh api -X POST "repos/$REPO/actions/runners/registration-token" --jq .token 2>/dev/null || true)"
  [ -n "$TOKEN" ] || echo "gh no pudo dar el token (¿tu cuenta es admin del repo?). Lo pido a mano."
fi
if [ -z "$TOKEN" ]; then
  if ! command -v gh >/dev/null 2>&1; then
    echo "Tip: instalando gh (sudo apt install gh) y corriendo 'gh auth login', este paso es automático."
  fi
  echo
  echo "Pegá el token de registro (GitHub → Settings → Actions → Runners → New self-hosted runner,"
  echo "el texto después de --token):"
  read -r -p "Token: " TOKEN </dev/tty
  TOKEN="$(printf '%s' "$TOKEN" | tr -d '[:space:]')"
fi
[ -n "$TOKEN" ] || { echo "Falta el token" >&2; exit 1; }

say "Registrando el agente \"$RUNNER_NAME\" en $REPO"
./config.sh --unattended --url "https://github.com/$REPO" --token "$TOKEN" \
  --name "$RUNNER_NAME" --labels "$LABELS" --work _work --replace

say "Instalándolo como servicio"
sudo ./svc.sh install "$USER"
sudo ./svc.sh start

say "¡Listo! El agente quedó en $RUNNER_DIR"
echo "  Debería verse como 'Idle' en https://github.com/$REPO/settings/actions/runners"
echo "  Desde ahora, cada push a main actualiza la app en esta Raspberry."
