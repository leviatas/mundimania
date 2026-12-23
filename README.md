# 🧩 Mundimanía

Plataforma para que chicos y chicas (8+ años) **creen juegos programando con bloques**, al estilo Scratch pero con
superpoderes, pensada para usarse cómodamente en **tablet y celular**.

## ¿Qué trae?

- **Editor de bloques** (Blockly con estilo "Scratch") en español, con más de 100 bloques en 10 categorías:
  Eventos, Movimiento, Apariencia, Sonido, Control, Sensores, Operadores, Variables, y tres nuevas:
  - 🪐 **Física**: gravedad, saltos, velocidad, rebote, fricción y plataformas sólidas (¡juegos de plataformas en minutos!).
  - ✨ **Efectos**: explosiones de partículas, confeti, sacudir pantalla, destellos, rastro/lápiz arcoíris, sellos y **cámara que sigue** al personaje.
  - 🎮 **Juego**: puntos, vidas y nivel con marcador automático, carteles, "¡ganaste!" / "fin del juego" y controles táctiles.
- **Modo Fácil ⭐ / Pro 🧩** (selector arriba, en la barra): el modo Fácil cambia la caja de bloques por **súper bloques**,
  tarjetas sueltas que ya traen un comportamiento entero (sin "al hacer clic en ▶" ni "por siempre"):
  - 🦸 **Jugador**: moverse con flechas / a los costados / con el dedo, personaje de plataformas, disparar, cámara que sigue.
  - 👾 **Se mueve solo**: ir y venir, rebotar, caer del cielo, cruzar la pantalla, pasear, perseguir, aparecer copias, animaciones, ser un piso.
  - 💥 **Choques**: "cuando choco con X → +1 punto / pierdo una vida / exploto / vuelvo al inicio / se gana / se pierde" y "cuando me tocan → …".
  - 🏆 **Reglas**: ganar con N puntos, vidas, cuenta regresiva, fondo, mensaje al empezar.
  - El modo Fácil está ordenado **por tipo de juego**: 🦘 Plataformas, 🥊 Pelea, 🚀 Naves, 🧺 Atrapar, 🏃 Esquivar,
    🧩 Laberinto y 🧠 Didácticos. Cada tipo trae tarjetas ya configuradas, un **juego medio armado** para empezar
    y **piezas prehechas** (🧰) que se agregan con un toque: pisos, lava, pinchos, trampolines, enemigos, monedas,
    luchadores con barra de energía, cofres que hacen preguntas de matemática o de palabras, etc.
  - **Piezas dibujadas con Canvas** (disfraces que empiezan con `#`, en la pestaña "Dibujos"): pisos de pasto,
    piedra y madera, nubes, ladrillos, paredes de laberinto, cajas, lava y agua animadas, pinchos, trampolín,
    monedas que giran, gemas, corazones, bandera de meta, cofre, portal, diana, bomba y árbol.
  **Pisos estirables**: al elegir un piso, pared, lava, agua o pinchos en el escenario aparecen manijas para
  estirarlo a lo largo (y a lo alto, en los que se puede); también con “largo %” y “alto %” en el panel del objeto.
  La puerta 🚪 también se estira a lo largo y a lo alto.
  **Clic derecho** sobre un objeto del escenario (en modo edición): menú para copiarlo o eliminarlo.
  Trae 5 juegos de ejemplo armados solo con súper bloques. En modo Pro los súper bloques siguen disponibles en la última categoría
  y los dos tipos de bloques se pueden mezclar.
  - **Las tarjetas se abren y se achican 🔍📦**: cada súper bloque tiene al final un botón **🔍 abrir** que lo
    convierte en los **bloques de verdad** que hacen eso (eventos, "por siempre", "si", teclas, puntos…), con un
    globito 💬 que explica qué hace. El bloque de arriba de esos programas tiene un botón **📦 achicar** que los
    vuelve a juntar en la tarjeta para que no ocupen lugar. Si se cambió algo adentro, la tarjeta lo guarda (se ve
    "abrir ✏️", sus opciones quedan trabadas y el juego usa los bloques cambiados); al abrirla otra vez aparecen tal
    cual quedaron. También desde el menú del bloque o del fondo ("Abrir todas" / "Achicar todas"). La conversión está en
    `frontend/src/blocks/expand.js`; para eso hay bloques Pro de nivel medio (caminar sin atravesar paredes, pegar
    una piña, quedar K.O., "👉 que el otro haga…", preguntar una cuenta, parpadear, desaparecer…).
  - La cuenta regresiva usa una **variable de verdad** ("⏱️ tiempo"), que se ve en pantalla, y la tarjeta
    "🔢 cuando los puntos llegan a N →" muestra cómo el juego guarda y compara números.
- **🔒 Candado de los bloques** (botón 🔓/🔒 arriba de los bloques): con los bloques trabados no se mueven ni se
  borran; arrastrar con el dedo o el mouse mueve el área, así se puede recorrer el código sin desarmarlo. Se recuerda
  en el navegador y no cambia lo que se guarda.
- **🎯 Desafíos del día y ⭐ estrellas** (botón 🎯 arriba de los bloques, ❓ Ayuda, "Programar" del modo Fácil):
  67 desafíos en 3 niveles (⭐ fáciles, ⭐⭐ medianos, ⭐⭐⭐ difíciles) que no se resuelven con una tarjeta: cambiar
  números, "si", variables, "repetir", mensajes, clones, preguntas… y algunos de jugar (ganar tu juego, llegar a 20
  puntos, 3 niveles, un minuto vivo). Están en `frontend/src/challenges.js`.
  - Cada día hay **3 desafíos del día** (uno de cada nivel, los mismos para todos ese día) que dan **estrellas dobles**;
    hacer los 3 da +3 ⭐ y sigue la **racha 🔥**. Los demás dan sus estrellas la primera vez.
  - Se marcan solos: un desafío cuenta cuando el proyecto abierto pasa de no cumplirlo a cumplirlo (abrir un ejemplo
    que ya lo tiene no vale) y de los programas de tarjeta solo cuenta lo que se cambió o agregó. Con "🧩 Mostrame cómo"
    da 1 ⭐. Los desafíos que se resuelven cambiando algo adentro de una tarjeta (súper salto, 5 vidas, jefe…) tienen
    **"👆 Enseñame paso a paso"**: un tutorial que señala el botón 🔍 abrir, el bloque a cambiar y el 📦 achicar.
  - Las estrellas se juntan y nunca se gastan: suben el **título** (de 🐣 Aprendiz a 👑 Majestad de los bloques) y
    destraban **avatares y marcos**. El avatar se ve arriba a la derecha y se puede poner como un objeto del juego.
    Todo queda guardado en el navegador (`frontend/src/stars.js`).
- **Eventos potentes**: al chocar con otro objeto, al tocar un objeto, al tocar el escenario, mensajes, clones.
- **Niveles 🏁**: en Objetos → Niveles se agregan niveles (cada uno es una copia editable del anterior, con sus
  objetos, fondo y tamaño). Se pasa al siguiente con el bloque “pasar al siguiente nivel”, o en el modo Fácil con la
  🚪 Puerta o la tarjeta “➡️ se pasa al siguiente nivel”; los puntos y las vidas se conservan y después del último se gana.
  Al llegar a la puerta se ve la animación: la puerta se abre, el personaje entra, se cierra y un círculo cierra la
  pantalla sobre la puerta y se vuelve a abrir en el nivel nuevo.
- **Sensores extra**: inclinación del dispositivo (tablet/celu), dedo/mouse, cronómetro, preguntar y responder.
- **Sonidos sintetizados** (sin archivos): pop, moneda, salto, láser, explosión, notas musicales y voz en voz alta.
- **Objetos con emojis**: cientos de personajes listos, con varios disfraces.
- **Pensado para pantallas táctiles**: pestañas Bloques / Escenario / Objetos en celular, botones grandes,
  cruceta + botones A/B en pantalla al jugar, pantalla completa.
- **Versión a la vista**: arriba, al lado del logo, se ve la versión y el commit publicado (al pasar el mouse, la fecha en que se armó).
- **Paneles a gusto** (computadora y tablet): el botón ⇄ de la barra de bloques intercambia los bloques con el panel de
  objetos (objetos a la izquierda; escenario y bloques a la derecha). Se guarda.
- **Guardar y compartir**: guardado automático en el dispositivo, guardado en la nube, enlace para **jugar** y enlace
  para **ver los bloques** (remix), galería de la comunidad con ❤️ y contador de partidas.
- **5 ejemplos** para arrancar: ¡Hola Mundi!, Atrapa estrellas, Saltarín (plataformas), Fiesta de globos (clones), Arte arcoíris.

## Arquitectura

```
frontend/   React 19 + Vite + Blockly   → servido por nginx (contenedor "web")
backend/    Node 24 sin dependencias (node:http + node:sqlite) → contenedor "api", datos en el volumen "mundimania-data"
cloudflared Túnel de Cloudflare (perfil "tunnel") → publica "web" en Internet sin abrir puertos
```

- `web` (nginx) sirve la app y reenvía `/api/*` a `api:3000`.
- Los proyectos se guardan en SQLite. Quien crea un proyecto recibe un *token de edición* que queda en su navegador;
  sin ese token nadie más puede modificarlo (los demás hacen un "remix", una copia).
- El código de los proyectos **nunca se guarda**: se regenera desde los bloques en cada navegador, y todos los valores
  de los bloques se escapan, así un proyecto publicado no puede inyectar código.
- Protecciones para un sitio público infantil: límite de creaciones por IP, filtro de palabras en títulos y apodos,
  y la galería se puede apagar con `GALLERY_ENABLED=false`.
  Para publicar en la comunidad hay nombres que no se permiten (en el título, el apodo o los nombres de los objetos);
  se pueden sumar más con `BLOCKED_NAMES=nombre1,nombre2` en el `.env`.
- **Guardado automático en la nube**: cada 10 minutos, si hubo cambios, el proyecto se guarda solo (si todavía no estaba
  en la nube se guarda sin publicar; si ya estaba publicado, sigue publicado). No se guarda mientras se está jugando.

## Desarrollo local

```bash
# API
cd backend && npm run dev          # http://localhost:3000

# Web (en otra terminal)
cd frontend && npm install && npm run dev   # http://localhost:5173 (proxy /api → :3000)
```

## Producción con Docker Compose

```bash
cp .env.example .env        # completá CLOUDFLARE_TUNNEL_TOKEN
docker compose --profile tunnel up -d --build
```

Sin el perfil `tunnel` queda accesible solo en la red local: `http://IP:8080`.

## Publicar en la Raspberry Pi + Cloudflare

1. **Cloudflare** → Zero Trust → *Networks → Tunnels* → *Create a tunnel* (tipo *Cloudflared*), nombre `mundimania`.
   Copiá el **token** que aparece en el comando de Docker.
2. En el túnel, pestaña *Public Hostname* → agregá `mundimania.leviatas.com` con
   servicio **HTTP** y URL **`web:80`**.
3. En la Raspberry (Raspberry Pi OS de 64 bits):
   ```bash
   curl -fsSL https://raw.githubusercontent.com/leviatas/mundimania/main/scripts/deploy-raspberry.sh | bash
   ```
   El script instala Docker si falta, clona/actualiza el repo en `~/mundimania`, te pide el token y levanta todo.
   Para actualizar después, volvé a correrlo (`~/mundimania/scripts/deploy-raspberry.sh`).

Variables útiles (en `.env`): `WEB_PORT`, `GALLERY_ENABLED`, `CREATE_LIMIT_PER_HOUR`.
Respaldo de la base: `docker compose cp api:/data/mundimania.db ./backup.db`.

## Actualización automática (CI/CD)

Cada push a `main` dispara `.github/workflows/deploy.yml`:

1. **Compilar y revisar** (en GitHub): build del frontend, chequeo del backend y del `docker-compose.yml`.
2. **Actualizar la Raspberry** (en el agente propio de la Raspberry): corre `scripts/deploy-raspberry.sh`, que baja `main` en `~/mundimania` y reconstruye los contenedores, y después verifica `/api/health`.

### Instalar el agente en la Raspberry (una sola vez)

1. Recomendado: instalá y logueá la CLI de GitHub en la Raspberry (`sudo apt install gh && gh auth login`), así el script pide el token solo.
   Si no, en GitHub: **Settings → Actions → Runners → New self-hosted runner** y copiá el token que aparece después de `--token` (vence en 1 hora).
2. En la Raspberry:

   ```bash
   cd ~/mundimania && git pull
   ./scripts/install-github-runner.sh
   ```

   Queda instalado en `~/agents/mundimania` como servicio (arranca solo al prender la Raspberry).
3. En **Settings → Actions → Runners** el agente tiene que aparecer como *Idle*.

> ⚠️ El repo es público: en **Settings → Actions → General → Fork pull request workflows** elegí
> *Require approval for all external contributors*, así nadie puede correr código en tu Raspberry con un PR.

Con `gh` también se administra todo:

```bash
gh run list -R leviatas/mundimania                 # ver los deploys
gh run watch -R leviatas/mundimania                # seguir uno en vivo
gh workflow run "CI/CD" -R leviatas/mundimania     # desplegar a mano sin hacer push
gh api repos/leviatas/mundimania/actions/runners --jq '.runners[] | [.name,.status] | @tsv'   # estado del agente
```

O desde la web: **Actions → CI/CD → Run workflow**.
