# Publicar STRYX con multijugador (Cloudflare)

El juego tiene dos partes:

- **El cliente**: lo que se abre en el navegador (`dist/`: `index.html`, `assets/`…).
- **El servidor multijugador**: un Worker de Cloudflare con Durable Objects (`server/`). Hay uno para el vestíbulo (quién está conectado, grupos, chat) y otro para cada partida en grupo. Ese Durable Object **ejecuta la partida**: bots, rondas, economía y daño. Es la autoridad, y los jugadores solo le mandan lo que hacen.

Todo cabe en el **plan gratuito** de Cloudflare y no hace falta tarjeta.

---

## Lo que necesitas de tu cuenta de Cloudflare

1. **Una cuenta gratuita** en <https://dash.cloudflare.com/sign-up>. Si ya publicas el juego en Cloudflare, sirve la misma.
2. **Un subdominio `workers.dev`**. La primera vez que despliegues, Wrangler te pedirá un nombre (por ejemplo `kaiser`) y tu servidor quedará en `https://stryx.kaiser.workers.dev`. Si ya tienes uno, se usa ese. Para verlo o cambiarlo: **Workers & Pages → Overview → «Your subdomain» (a la derecha)**.
3. **Autorizar Wrangler** en tu navegador con `npx wrangler login`. No tienes que darme ninguna clave ni token: el permiso se queda en tu ordenador.

Nada más: los Durable Objects con SQLite (los que usa el juego) están incluidos en el plan gratuito.

---

## Opción A (recomendada): todo en un Worker

El mismo Worker sirve el juego y el multijugador en el mismo dominio. Es un solo comando y no hay que configurar nada más.

Abre **PowerShell** en la carpeta del juego:

```powershell
cd C:\STRYX
npm install                 # instala three.js y wrangler (solo la primera vez)
npx wrangler login          # se abre el navegador: inicia sesión y pulsa "Allow" (solo la primera vez)
npm run deploy              # construye (node build.js) y publica (wrangler deploy)
```

Al terminar verás algo así:

```
Deployed stryx triggers
  https://stryx.TU-SUBDOMINIO.workers.dev
```

Para comprobarlo, abre `https://stryx.TU-SUBDOMINIO.workers.dev/estado`. Tiene que responder `{"ok":true,"juego":"STRYX",…}`. El juego está en `https://stryx.TU-SUBDOMINIO.workers.dev/`.

Cada vez que cambies algo, vuelve a ejecutar `npm run deploy`.

---

## Opción B: el juego en Cloudflare Pages y el servidor en un Worker

Esta opción es útil si quieres seguir con tu proyecto de Pages (y su dominio).

1. Publica el servidor como en la opción A (`npm install`, `npx wrangler login`, `npm run deploy`) y apunta la dirección `https://stryx.TU-SUBDOMINIO.workers.dev`.
2. Construye el cliente diciéndole dónde está el servidor. Fíjate en que empieza por **`wss://`** y acaba en **`/ws`**:

   ```powershell
   $env:STRYX_SERVIDOR = "wss://stryx.TU-SUBDOMINIO.workers.dev/ws"
   npm run build
   ```

   Así se escribe `dist/servidor.json` con esa dirección. También puedes editar ese archivo a mano: `{"ok":true,"ws":"wss://stryx.TU-SUBDOMINIO.workers.dev/ws"}`.
3. Sube la carpeta `dist` a Pages. Puedes hacerlo con este comando (crea el proyecto `stryx` si no existe):

   ```powershell
   npx wrangler pages deploy dist --project-name stryx
   ```

   O desde el panel, como hacías hasta ahora: **Workers & Pages → tu proyecto → Create deployment → arrastrar la carpeta `dist`**.

Si `servidor.json` dice `{"ok":false}`, el juego funciona igual, pero sin multijugador: solo partidas contra bots.

---

## Probar en tu ordenador antes de publicar

```powershell
npm run dev        # construye y arranca el servidor local en http://127.0.0.1:8787
```

Abre `http://127.0.0.1:8787` en una ventana normal y en otra de incógnito (son dos jugadores distintos). En la primera, entra en **Amigos** (arriba a la derecha) y pulsa **ENLACE DE INVITACIÓN**. Pega el enlace en la ventana de incógnito.

La prueba automática con dos navegadores se lanza con `npm run test:online` y necesita `npm run dev` funcionando en otra ventana.

---

## Cómo jugar con tu amigo (paso a paso)

1. Abre el juego (la dirección de la opción A o tu web de Pages). En la barra de arriba, el icono de amigos debe mostrar que hay conexión.
2. Pulsa el icono de **amigos** (arriba a la derecha). Verás **TU CÓDIGO DE GRUPO** (por ejemplo `STX-4K9P`) y el botón **ENLACE DE INVITACIÓN**.
3. Pásale a tu amigo el enlace, por ejemplo por WhatsApp. Al abrirlo entra directo a tu grupo. También puede escribir tu código en **UNIRSE CON UN CÓDIGO**.
4. En la sala verás su tarjeta junto a la tuya. Tú eres el **líder**: elige el modo (No competitivo o Competitivo) y pulsa **BUSCAR PARTIDA**.
5. Cada uno elige su personaje. No podéis repetir dentro del equipo.
6. Jugáis **en el mismo equipo**. Los demás huecos los ocupan bots, con `BOT` delante del nombre.
7. Si a alguno se le corta la conexión, el juego se reconecta solo. Si alguien recarga la página, vuelve a la partida. Si uno sale, la partida sigue para el otro, porque la ejecuta el servidor y no el navegador del líder.

---

## Límites del plan gratuito (de sobra para jugar entre amigos)

| Recurso | Límite diario | Lo que gasta STRYX |
|---|---|---|
| Peticiones a Durable Objects | 100.000 | Cada jugador manda 30 mensajes por segundo en partida, y 20 mensajes cuentan como 1 petición. Son unas 5.400 por jugador y hora, así que entre dos podéis jugar **unas 9 horas al día**. |
| Tiempo de cómputo | 13.000 GB·s | Una partida activa gasta 0,125 GB × los segundos que dura. Da para más de 20 horas de partida al día. |
| Almacenamiento | 5 GB | No se guarda nada en el servidor. |

Los límites se reinician cada día a las 00:00 UTC (la 1:00 o las 2:00 en España). Si se agotan, el multijugador deja de conectar hasta entonces, pero las partidas contra bots siguen funcionando.

---

## Si algo falla

- **«El juego online no está disponible»**: abre `/servidor.json` en tu dominio. En la opción A debe responder el Worker (`"juego":"STRYX"`). En la opción B debe tener la dirección `wss://…/ws` de tu Worker, y `https://stryx.TU-SUBDOMINIO.workers.dev/estado` tiene que responder.
- **Ver lo que pasa en el servidor en directo**: `npx wrangler tail stryx`.
- **Error de migración al desplegar**: no cambies los nombres `Vestibulo` y `Partida` de `wrangler.toml`; están ligados a la migración `v1`.
- **Se ha borrado el subdominio o lo quieres cambiar**: en **Workers & Pages → Overview → Your subdomain**. Si lo cambias, en la opción B vuelve a construir con la dirección nueva.

## Archivos

| Archivo | Qué es |
|---|---|
| `wrangler.toml` | Configuración del Worker: Durable Objects, migración y carpeta `dist` con el juego. |
| `server/worker.js` | El Worker y los dos Durable Objects (vestíbulo y partida). |
| `server/servidor_juego.js` | El modo servidor dedicado: el líder movido por la red y la validación de posiciones y disparos. |
| `server/shim.js` | Entorno de navegador falso para ejecutar el juego en el servidor sin pantalla. |
| `server/juego.gen.js` | **Generado** por `node build.js`: el juego completo empaquetado para el servidor (no se edita). |
| `src/net/60b_servidor.js` | Cliente: la conexión WebSocket, la reconexión y el enlace de invitación. |
| `src/net/62_partida_servidor.js` | Cliente: partidas con servidor, interpolación, correcciones y volver a una partida tras recargar. |
