/* ===== Campo de tiro por zonas (fase 6): armería, galería con dianas a 10/20/30/50 m, arena de bots, muro de
   retroceso, sitio A para practicar el plantado (ataque y defensa) y circuito de parkour.
   Se genera por código sobre la rejilla táctica (celda de 1,5 m): '#' muro, 'l' muro bajo, 'c' caja, dígitos = suelo
   elevado (×0,4 m), 'a' salida, 'A'/'B' sitios. Sustituye al campo antiguo (una explanada) antes de que lo lea el mapa. ===== */
(() => {
  const W = 100, H = 76, g = Array.from({ length: H }, () => Array(W).fill('#'));
  const fill = (x0, z0, x1, z1, ch) => { for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if (g[z] && x >= 0 && x < W) g[z][x] = ch; };
  const art = (x0, z0, rows) => rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] !== ' ') g[z0 + j][x0 + i] = r[i]; });

  // ---------- huecos de cada zona ----------
  fill(3, 3, 36, 30, '.');     // parkour (noroeste)
  fill(3, 34, 36, 72, '.');    // arena de bots (oeste)
  fill(40, 17, 59, 56, '.');   // galería de tiro (norte)
  fill(40, 57, 59, 72, '.');   // armería (centro sur, salida)
  fill(64, 3, 96, 58, '.');    // sitio y patio (noreste)
  fill(84, 59, 96, 72, '.');   // salida atacante del ejercicio de plantado (sureste)
  fill(64, 62, 80, 72, '.');   // muro de retroceso (sur)

  // ---------- pasos entre zonas ----------
  fill(37, 62, 39, 66, '.');   // armería ↔ arena
  fill(60, 66, 63, 69, '.');   // armería ↔ retroceso
  fill(60, 57, 63, 58, '.');   // armería ↔ patio
  fill(17, 31, 20, 33, '.');   // arena ↔ parkour

  // ---------- armería y galería ----------
  fill(46, 67, 53, 71, 'a');               // salida del jugador
  fill(42, 56, 57, 56, 'l');               // mostrador de tiro (línea de fuego); pasos libres a los lados

  // ---------- arena de bots ----------
  fill(4, 64, 11, 71, 'B');                // sitio B pequeño (plantado libre)
  fill(6, 67, 7, 68, 'c');
  fill(4, 36, 10, 38, '3'); fill(4, 39, 10, 39, '2'); fill(4, 40, 10, 40, '1');   // balcón con escalones
  fill(20, 50, 23, 50, 'l'); fill(12, 58, 12, 60, 'l'); fill(26, 40, 27, 41, 'l'); fill(15, 66, 18, 66, 'l');
  fill(16, 44, 17, 45, 'c'); fill(28, 54, 29, 55, 'c'); fill(8, 48, 9, 49, 'c'); fill(22, 68, 23, 69, 'c'); fill(31, 46, 32, 47, 'c');

  // ---------- sitio A y patio ----------
  fill(68, 18, 96, 20, '#'); fill(78, 18, 83, 20, '.');                 // muro sur del sitio con la entrada principal
  fill(68, 3, 71, 17, '#'); fill(68, 9, 71, 12, '.');                  // muro oeste con la entrada por el pasillo
  fill(91, 7, 96, 17, '#');                                             // cierre este
  fill(72, 7, 90, 17, 'A');                                             // sitio A
  fill(75, 9, 76, 10, 'c'); fill(85, 12, 86, 13, 'c'); fill(80, 15, 81, 16, 'c'); fill(79, 8, 82, 8, 'l'); fill(88, 8, 90, 9, '3'); fill(88, 10, 90, 10, '2');
  fill(70, 26, 71, 27, 'c'); fill(88, 30, 89, 31, 'c'); fill(76, 34, 80, 34, 'l'); fill(84, 40, 85, 42, 'l'); fill(72, 44, 75, 47, '#');
  fill(66, 50, 67, 51, 'c'); fill(80, 52, 81, 53, 'c'); fill(92, 24, 95, 28, '2'); fill(92, 29, 95, 29, '1'); fill(90, 47, 91, 48, 'c');
  fill(84, 62, 85, 63, 'c'); fill(93, 69, 94, 70, 'c');

  // ---------- parkour: escaleras, viga estrecha, pilares con saltos, torre y bajada a la meta ----------
  // subida por el oeste (salida en el suelo, z 26-29), viga hacia el este, pilares, torre y bajada en escalones hasta la meta
  fill(5, 23, 8, 24, '1'); fill(5, 21, 8, 22, '2'); fill(4, 19, 9, 20, '3');            // escalones
  fill(4, 13, 9, 16, '3');                                                              // salto de 3 m al mismo nivel
  fill(4, 4, 9, 10, '5');                                                               // torre oeste (control 1)
  fill(11, 6, 20, 6, '5');                                                              // viga de una celda (1,5 m)
  fill(23, 5, 24, 7, '6'); fill(26, 5, 27, 7, '7');                                     // pilares (control 2 en el segundo)
  fill(29, 4, 35, 9, '9');                                                              // torre este, 3,6 m (control 3)
  fill(30, 11, 35, 13, '8'); fill(30, 16, 35, 18, '6'); fill(30, 20, 35, 21, '4');      // bajada con huecos (control 4 en el último)
  fill(30, 23, 33, 23, '2'); fill(30, 24, 33, 24, '1');
  fill(14, 12, 15, 13, 'c'); fill(20, 16, 21, 17, 'c'); fill(14, 20, 15, 21, 'c'); fill(24, 24, 25, 25, 'c'); fill(18, 10, 21, 10, 'l');

  // ---------- muro de retroceso: el panel va en la cara norte (z = 61) ----------
  // (el tablero y las marcas de 5, 10 y 15 m se dibujan en 47_campo.js)

  const rows = g.map(r => r.join(''));
  D.tacRaw.campo = {
    rows,
    zones: [
      ['Armería', 40, 59, 59, 72], ['Galería', 40, 17, 59, 58], ['Arena', 3, 34, 39, 72], ['Sitio B', 4, 64, 11, 71], ['Balcón', 4, 36, 10, 40],
      ['Parkour', 3, 3, 36, 30], ['Retroceso', 64, 62, 80, 72], ['Sitio A', 72, 7, 90, 17], ['Base defensora', 72, 3, 90, 6], ['Pasillo', 64, 3, 67, 20],
      ['Entrada A', 78, 18, 83, 20], ['Patio', 64, 21, 96, 58], ['Salida atacante', 84, 59, 96, 72],
    ],
    sites: {
      A: { entries: [[80, 21], [66, 11]], holds: [[74, 8], [87, 15], [82, 11], [89, 8], [73, 14]], smokes: [[80, 19], [70, 10]] },
      B: { entries: [[12, 63]], holds: [[5, 65]], smokes: [[12, 63]] },
    },
    stage: { A: [[80, 30], [66, 24]], B: [[16, 62]] },
    mid: [[49, 64]],
    doors: [[37, 62, 39, 66], [60, 66, 63, 69], [60, 57, 63, 58], [17, 31, 20, 33], [78, 18, 83, 20], [68, 9, 71, 12]],
  };
})();
