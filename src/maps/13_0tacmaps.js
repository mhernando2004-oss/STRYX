/* ===== Mapas tácticos de ataque/defensa (fase 8): Linterna, Dársena y Cúspide =====
   Cada mapa se dibuja en celdas de 1,5 m con rectángulos (greybox). Grandes pero tácticos: tres calles (A, medio y B)
   unidas por pasos estrechos y desfasados; desde ninguna base se ve el medio ni la base rival y casi ninguna línea de
   visión pasa de 55-60 m (se comprueba con un trazado de rayos por celdas antes de cerrar cada mapa).
   Tiempos de rotación (A* en celdas de centro a centro, 5,4 m/s, sin atajos por esquinas ni saltos: lo que hacen los bots):
                 atk→A  atk→B  def→A  def→B   A↔B
     Linterna    22,1   24,9   11,9   10,6   16,8
     Dársena     23,9   24,2   10,6   11,4   16,9
     Cúspide     22,8   24,1    9,6    9,5   16,6
   Celdas:  #  muro o edificio (6,5 m)          k  contenedores apilados (5,2 m)      v  vagón, quiosco o caseta (3,9 m)
            l  muro bajo o mostrador (1,1 m)    c  caja o puesto (1,6 m)               1-9  suelo elevado (×0,4 m)
            a/d  aparición atacante/defensora   A/B  zona de plantado                  .  suelo
            ~  agua profunda (no se pisa; las balas chapotean)   h  vehículo (choca a 3,6 m; lo dibuja el atrezo)
   Datos de cada mapa (en celdas): zones (zonas con nombre), sites (entradas, posiciones de defensa y humos), stage
   (espera antes de entrar), mid, doors (estrechamientos), surf (superficies para los pasos), lights (luz horneada),
   roofs (techos con lucernarios) y props (piezas de decorado con sitio fijo). */
D.tacRaw = {};
{
  const G = (W, H, ch) => {
    const g = Array.from({ length: H }, () => Array(W).fill(ch || '#'));
    const f = (x0, z0, x1, z1, c) => { for (let z = Math.min(z0, z1); z <= Math.max(z0, z1); z++) for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) if (g[z] && x >= 0 && x < W) g[z][x] = c; };
    return { f, rows: () => g.map(r => r.join('')) };
  };

  // ---------------- LINTERNA: mercado nocturno de farolillos y neón ----------------
  // Tres calles (A, medio, B) que no se ven entre sí: la bajada de los defensores choca con el pabellón del quiosco,
  // la galería del medio va en zeta alrededor del puesto del reloj y el pasaje atacante desemboca tras un gran puesto.
  {
    const M = G(88, 86), f = M.f;
    f(34, 2, 53, 7, 'd'); f(34, 78, 53, 83, 'a');
    // defensa: trastienda (A, entra por el norte de la base), almacén de la lonja (B, por el sur, y baja por el oeste de
    // la lonja: desde el callejón B no se ve) y bajada corta al quiosco; el pilar de carga de la base corta la línea
    // de un pasillo al otro
    f(18, 2, 33, 4, '.'); f(54, 5, 62, 7, '.'); f(18, 5, 23, 11, '.'); f(58, 8, 62, 16, '.'); f(42, 8, 45, 15, '.'); f(42, 3, 45, 6, '#');
    // sitio A: plaza del farolillo, con templete y balcón
    f(6, 12, 24, 28, '.'); f(8, 14, 22, 26, 'A');
    // A principal: puestos → callejón → plaza de la fuente → escalones → rellano → rampa en ele (ni el callejón ni
    // la fuente ven el sitio de punta a punta, y desde el balcón no se ve la fuente)
    f(6, 43, 11, 60, '.'); f(6, 36, 22, 42, '.'); f(10, 35, 13, 35, '.'); f(10, 32, 22, 34, '.'); f(16, 29, 22, 31, '.');
    f(25, 20, 34, 23, '.');                                                  // arcos (quiosco → A): dan al pabellón
    // sitio B: la lonja cubierta
    f(63, 14, 81, 26, '.'); f(65, 15, 79, 25, 'B'); f(71, 27, 76, 28, '.');
    f(75, 48, 81, 60, '.'); f(70, 39, 81, 47, '.'); f(71, 29, 76, 38, '.');
    f(53, 20, 62, 23, '.');                                                  // pórtico (quiosco → B): da al pabellón
    // medio: sala del quiosco (el pabellón en el centro parte la sala en anillo), galería norte, patio del reloj y galería sur
    f(35, 16, 52, 33, '.'); f(39, 18, 48, 25, 'v'); f(49, 29, 52, 31, 'v');
    f(45, 34, 51, 44, '.');
    f(34, 45, 52, 52, '.'); f(43, 47, 45, 50, 'v');
    f(34, 53, 40, 62, '.');
    // pasadizo (patio → fuente) y atajo (patio → calle B), los dos en zeta
    f(24, 46, 33, 48, '.'); f(24, 37, 27, 48, '.'); f(23, 37, 27, 42, '.');
    f(53, 47, 61, 49, '.'); f(58, 47, 61, 55, '.'); f(58, 53, 74, 55, '.');
    // atacantes: calle mayor y pasaje, con el gran puesto de farolillos delante de la salida
    // la calle se parte en tres: puestos oeste, patio de la salida y puestos este, unidos por puertas desfasadas
    f(6, 61, 23, 72, '.'); f(28, 63, 59, 72, '.'); f(64, 61, 81, 72, '.'); f(40, 73, 47, 77, '.');
    f(24, 64, 27, 66, '.'); f(60, 68, 63, 70, '.');
    f(38, 68, 50, 70, 'v');                                                  // gran puesto frente al pasaje
    f(30, 63, 33, 67, 'v'); f(50, 63, 53, 67, 'v'); f(54, 70, 57, 72, 'v'); // puestos que tapan las puertas y la boca de la galería
    // puestos en zigzag en el callejón A y en la calle B
    f(6, 50, 9, 53, 'v'); f(8, 56, 11, 58, 'v'); f(75, 50, 78, 52, 'v'); f(77, 56, 81, 58, 'v');
    // coberturas del sitio A
    f(13, 16, 17, 19, '3'); f(13, 20, 17, 20, '2'); f(13, 21, 17, 21, '1'); // templete con escalones al sur
    f(6, 12, 8, 13, '4'); f(6, 14, 8, 14, '3'); f(6, 15, 8, 15, '2'); f(6, 16, 8, 16, '1'); // balcón
    f(9, 22, 10, 23, 'c'); f(20, 15, 21, 16, 'c'); f(21, 24, 22, 25, 'c'); f(9, 17, 11, 17, 'l');
    // lonja (B)
    f(68, 17, 69, 18, '#'); f(74, 17, 75, 18, '#'); f(71, 21, 72, 22, '#'); f(65, 23, 66, 24, 'c'); f(78, 15, 79, 16, 'c'); f(77, 22, 80, 22, 'l');
    // fuente y patio de farolillos (el puesto del centro corta la línea calle B → callejón B)
    f(10, 38, 12, 40, 'l'); f(11, 39, 11, 39, '#');
    f(73, 41, 77, 44, 'v'); f(70, 46, 71, 46, 'l'); f(80, 40, 81, 41, 'c');
    f(8, 66, 9, 67, 'c'); f(78, 64, 79, 65, 'c'); f(6, 45, 6, 47, 'l');
    // coberturas del medio y de la calle
    f(36, 31, 37, 32, 'c'); f(44, 27, 45, 27, 'l'); f(46, 40, 47, 41, 'c'); f(37, 49, 38, 50, 'c'); f(49, 46, 50, 46, 'l'); f(38, 56, 39, 57, 'c');
    f(36, 65, 37, 66, 'c'); f(46, 64, 47, 65, 'c'); f(57, 64, 58, 65, 'c');
    // mostradores de los puestos pegados a las fachadas (cobertura baja con toldo)
    for (const x of [8, 15, 29, 66, 74]) f(x, 72, x + 3, 72, 'l');
    for (const x of [13, 66]) f(x, 61, x + 3, 61, 'l');
    D.tacRaw.linterna = {
      rows: M.rows(),
      zones: [['Base defensora', 34, 2, 53, 7], ['Trastienda', 18, 2, 33, 11], ['Almacén de la lonja', 54, 5, 62, 16], ['Bajada', 42, 8, 45, 15],
        ['Sitio A', 6, 12, 24, 28], ['Templete', 13, 16, 17, 21], ['Balcón', 6, 12, 8, 16], ['Arcos', 25, 20, 34, 23], ['Rampa', 16, 29, 22, 31], ['Rellano', 10, 32, 22, 35],
        ['Fuente', 6, 36, 22, 42], ['Callejón A', 6, 43, 11, 60], ['Pasadizo', 23, 37, 33, 48], ['Quiosco', 35, 16, 52, 33], ['Tarima', 35, 26, 52, 33],
        ['Galería norte', 45, 34, 51, 44], ['Patio del reloj', 34, 45, 52, 52], ['Galería sur', 34, 53, 40, 62],
        ['Pórtico', 53, 20, 62, 23], ['Sitio B', 63, 14, 81, 26], ['Callejón B', 71, 27, 76, 38], ['Patio de farolillos', 70, 39, 81, 47],
        ['Calle B', 75, 48, 81, 60], ['Atajo', 53, 47, 74, 55], ['Puestos oeste', 6, 61, 27, 72], ['Calle mayor', 28, 63, 59, 72],
        ['Puestos este', 60, 61, 81, 72], ['Pasaje', 40, 73, 47, 77], ['Base atacante', 34, 78, 53, 83]],
      sites: {
        A: { entries: [[19, 29], [25, 21]], holds: [[15, 18], [7, 13], [22, 15], [10, 25], [20, 9]], smokes: [[17, 26], [22, 21], [8, 14]] },
        B: { entries: [[73, 27], [62, 21]], holds: [[80, 18], [65, 15], [78, 24], [71, 19], [60, 12]], smokes: [[73, 24], [65, 21], [71, 17]] },
      },
      stage: { A: [[16, 39], [9, 46], [37, 28]], B: [[79, 46], [79, 54], [46, 28]] },
      mid: [[37, 30], [48, 38], [40, 50]],
      doors: [[16, 29, 22, 29], [25, 20, 25, 23], [6, 60, 11, 60], [10, 35, 13, 35], [23, 37, 23, 42], [33, 46, 33, 48], [34, 62, 40, 62], [45, 34, 51, 34],
        [53, 47, 53, 49], [74, 53, 74, 55], [62, 20, 62, 23], [71, 27, 76, 27], [71, 38, 76, 38], [75, 47, 81, 47], [75, 60, 81, 60], [26, 64, 26, 66], [62, 68, 62, 70],
        [18, 11, 23, 11], [63, 14, 63, 16], [42, 8, 45, 8], [40, 77, 47, 77], [42, 15, 45, 15]],
      surf: [['baldosa', 6, 12, 24, 28], ['madera', 13, 16, 17, 21, 1], ['madera', 6, 12, 8, 16, 1], ['baldosa', 63, 14, 81, 26], ['madera', 35, 26, 52, 33],
        ['baldosa', 45, 34, 51, 44], ['baldosa', 34, 53, 40, 62], ['metal', 47, 37, 48, 38], ['metal', 35, 58, 36, 59], ['madera', 34, 2, 53, 7],
        ['agua', 13, 65, 15, 66], ['agua', 44, 71, 46, 72], ['agua', 70, 69, 72, 70], ['agua', 10, 44, 11, 45], ['agua', 79, 53, 80, 54],
        ['agua', 64, 19, 66, 21], ['agua', 76, 24, 79, 25], ['agua', 14, 41, 16, 42], ['agua', 29, 22, 30, 23], ['agua', 57, 21, 58, 22]],
      lights: [[15, 18, 0xff7a3d, 9, 3.6], [9, 15, 0xff9a52, 5], [21, 14, 0xff4fa3, 5], [9, 26, 0xff9a52, 5], [22, 26, 0xff4fa3, 5],
        [67, 16, 0xa8f4ff, 5, 6], [73, 20, 0xa8f4ff, 6, 6], [78, 16, 0xa8f4ff, 5, 6], [67, 24, 0x36b6ff, 5, 6], [78, 24, 0xa8f4ff, 5, 6],
        [43, 16, 0xffd23a, 5], [37, 21, 0xff4fa3, 5], [50, 22, 0x36b6ff, 5], [43, 29, 0xff9a52, 6], [48, 38, 0xffb860, 4],
        [39, 47, 0xff4fa3, 4], [50, 50, 0xffb860, 4], [37, 57, 0x36b6ff, 4], [30, 47, 0xff9a52, 3], [17, 39, 0xffb860, 3], [64, 54, 0xff4fa3, 3],
        [12, 66, 0xff4fa3, 5], [21, 68, 0x36b6ff, 5], [41, 65, 0xffd23a, 4], [43, 71, 0xff7a3d, 5], [56, 66, 0x4dffb5, 4], [62, 69, 0xff4fa3, 4], [74, 66, 0x36b6ff, 5],
        [10, 49, 0xff7a3d, 4], [7, 59, 0xffb860, 4], [14, 39, 0x36b6ff, 5], [17, 33, 0xff9a52, 4], [29, 22, 0xff4fa3, 4],
        [80, 51, 0xff4fa3, 4], [76, 58, 0x36b6ff, 4], [79, 44, 0xff7a3d, 5], [71, 44, 0xff9a52, 3], [73, 33, 0xffb860, 4], [57, 22, 0x36b6ff, 4],
        [26, 3, 0xffb860, 4], [58, 6, 0xffb860, 4], [60, 12, 0xa8f4ff, 3], [43, 11, 0xffd23a, 4], [43, 7, 0xffe2b0, 7], [43, 80, 0xffb860, 7], [43, 75, 0xff4fa3, 4], [21, 8, 0xff9a52, 3]],
      roofs: [[63, 14, 81, 26, 6.5, 'lonja'], [13, 16, 17, 20, 4.7, 'toldo']],
      props: { gate: [[37, 62], [48, 34]], fountain: [11, 39] },
    };
  }

  // ---------------- DÁRSENA: puerto de contenedores a media mañana ----------------
  // El medio son tres salas en fila (báscula, canal con puente y aduana) unidas por huecos desfasados; la rampa atacante
  // sale a un rellano en T, la explanada se parte en tres patios y las vías y el muelle tienen vagones y pilas en zigzag.
  {
    const M = G(90, 84), f = M.f;
    f(38, 2, 52, 7, 'd'); f(38, 77, 52, 82, 'a');
    // defensa: oficinas (A, salen por el norte de la base), pasillo de carga (B, por el sur) y bajada al medio;
    // el pilar de la base corta la línea de un pasillo al otro
    f(24, 2, 37, 4, '.'); f(53, 5, 66, 7, '.'); f(24, 5, 29, 11, '.'); f(62, 8, 66, 9, '.'); f(62, 10, 63, 13, '.');
    f(43, 8, 47, 15, '.'); f(44, 3, 46, 6, '#');
    // sitio A: patio de contenedores (oeste)
    f(5, 12, 27, 30, '.'); f(7, 14, 25, 28, 'A');
    // sitio B: almacén cubierto (este), con portón al sur, puerta lateral al oeste y entreplanta al norte
    f(62, 10, 84, 26, '.'); f(64, 12, 82, 24, 'B');
    // medio norte: báscula, con la caseta de pesaje delante de la bajada
    f(30, 16, 60, 33, '.'); f(39, 18, 51, 23, '#'); f(39, 24, 51, 26, 'k');
    f(28, 20, 29, 26, '.');                                                  // puerta norte (báscula → A)
    f(61, 28, 71, 31, '.');                                                  // oficina del muelle (báscula → B)
    // canal (agua por la cintura) con puente: se baja desde la báscula por los dos extremos y por el puente
    f(30, 34, 35, 36, '.'); f(41, 34, 48, 36, '.'); f(55, 34, 60, 36, '.'); f(32, 37, 58, 41, '.');
    // aduana: nave abierta con la caseta del registro en el centro; sale al sur por dos controles
    f(41, 42, 48, 42, '.'); f(32, 43, 58, 54, '.'); f(38, 45, 51, 50, '#');
    f(34, 55, 38, 61, '.'); f(52, 55, 56, 61, '.');
    // A principal: vías desde la carga oeste; B principal: muelle desde la carga este
    f(5, 31, 15, 61, '.'); f(5, 62, 29, 70, '.');
    f(72, 27, 84, 61, '.'); f(61, 62, 84, 70, '.');
    // salida atacante: rampa que sube a un rellano en T y explanada central, unida a las cargas por puertas desfasadas
    f(42, 72, 48, 76, '.'); f(34, 72, 56, 74, '.'); f(34, 71, 37, 71, '.'); f(53, 71, 56, 71, '.');
    f(32, 62, 58, 70, '.'); f(41, 62, 49, 67, 'k');
    f(30, 63, 31, 66, '.'); f(59, 63, 60, 66, '.'); f(20, 63, 23, 66, 'k'); f(67, 63, 70, 66, 'k');
    // contenedores del patio A (bloques de 2×4 celdas = 3 × 6 m) y la grúa (cielo de A)
    f(10, 16, 11, 19, 'k'); f(17, 22, 20, 23, 'k'); f(21, 14, 22, 17, 'k'); f(9, 25, 12, 26, 'k'); f(23, 21, 25, 23, 'k');
    f(5, 12, 7, 13, '5'); f(5, 14, 7, 14, '4'); f(5, 15, 7, 15, '3'); f(5, 16, 7, 16, '2'); f(5, 17, 7, 17, '1');
    f(14, 18, 15, 19, 'c'); f(23, 27, 24, 28, 'c'); f(13, 27, 15, 27, 'l');
    // verja del patio: la entrada desde las vías se estrecha a 7,5 m; la puerta norte a 6 m
    f(5, 30, 6, 31, '#'); f(12, 30, 15, 31, '#'); f(28, 20, 29, 20, '#'); f(28, 25, 29, 26, '#');
    // almacén: entreplanta con escaleras a los dos lados, palés y carretillas
    f(67, 10, 82, 11, '4'); f(64, 10, 64, 11, '1'); f(65, 10, 65, 11, '2'); f(66, 10, 66, 11, '3');
    f(83, 10, 84, 11, '3'); f(83, 12, 84, 12, '2'); f(83, 13, 84, 13, '1');
    f(66, 13, 69, 15, 'k'); f(71, 15, 72, 16, 'c'); f(75, 18, 77, 19, 'c'); f(80, 21, 81, 22, 'c'); f(70, 21, 72, 21, 'l'); f(66, 19, 66, 21, 'k');
    f(62, 25, 84, 26, '#'); f(72, 25, 76, 26, '.'); f(62, 14, 63, 26, '#'); f(61, 19, 63, 22, '.');
    // báscula: pilas de contenedores y remolques; puente con rampas sobre el canal
    f(31, 24, 34, 27, 'k'); f(51, 26, 55, 32, 'k'); f(57, 19, 58, 22, 'c'); f(31, 18, 32, 19, 'c'); f(46, 26, 48, 26, 'l');
    f(41, 37, 48, 37, '1'); f(41, 38, 48, 40, '2'); f(41, 41, 48, 41, '1');
    // aduana: mostradores y cajas
    f(35, 45, 36, 46, 'c'); f(54, 50, 55, 51, 'c'); f(44, 52, 46, 52, 'l'); f(53, 44, 54, 45, 'c');
    // vías: vagones y contenedores en zigzag (no se ve de la carga oeste al patio A)
    f(8, 37, 9, 46, 'v'); f(5, 39, 7, 44, 'k'); f(10, 40, 11, 43, 'k');
    f(12, 49, 13, 58, 'v'); f(14, 51, 15, 56, 'k'); f(10, 52, 11, 55, 'k');
    f(9, 64, 10, 65, 'c'); f(22, 65, 23, 66, 'c'); f(18, 68, 20, 68, 'l');
    // muelle: pilas de contenedores en zigzag, bolardos y cajas
    f(72, 38, 75, 43, 'k'); f(76, 39, 80, 42, 'k'); f(78, 29, 81, 31, 'k'); f(77, 50, 80, 55, 'k'); f(81, 51, 84, 54, 'k');
    f(76, 32, 77, 33, 'c'); f(82, 45, 83, 46, 'c'); f(73, 58, 74, 59, 'c'); f(66, 29, 67, 30, 'c'); f(70, 65, 71, 66, 'c'); f(78, 67, 80, 67, 'l');
    // explanada central: cajas
    f(36, 66, 37, 67, 'c'); f(53, 63, 54, 64, 'c');
    f(85, 27, 85, 70, 'l'); f(86, 27, 89, 70, '~');                         // bordillo del muelle y agua profunda
    D.tacRaw.darsena = {
      rows: M.rows(),
      zones: [['Base defensora', 38, 2, 52, 7], ['Oficinas', 24, 2, 37, 11], ['Pasillo de carga', 53, 5, 66, 13], ['Bajada', 43, 8, 47, 15],
        ['Sitio A', 5, 12, 27, 30], ['Grúa', 5, 12, 7, 17], ['Puerta norte', 26, 20, 31, 26], ['Vías', 5, 31, 15, 61], ['Carga oeste', 5, 62, 31, 70],
        ['Báscula', 30, 16, 60, 33], ['Caseta', 39, 16, 51, 25], ['Canal', 30, 34, 60, 41], ['Puente', 41, 34, 48, 42], ['Aduana', 32, 42, 58, 54],
        ['Control oeste', 34, 55, 38, 61], ['Control este', 52, 55, 56, 61], ['Explanada', 32, 62, 58, 70], ['Rampa', 34, 71, 56, 76], ['Base atacante', 38, 77, 52, 82],
        ['Sitio B', 62, 10, 84, 26], ['Entreplanta', 64, 10, 84, 11], ['Puerta lateral', 61, 19, 63, 22], ['Portón', 72, 25, 76, 26],
        ['Oficina del muelle', 61, 27, 71, 31], ['Muelle', 72, 27, 84, 61], ['Carga este', 59, 62, 84, 70]],
      sites: {
        A: { entries: [[9, 30], [28, 22]], holds: [[6, 12], [24, 15], [13, 21], [19, 26], [26, 10]], smokes: [[9, 27], [26, 22], [6, 14]] },
        B: { entries: [[74, 26], [62, 20]], holds: [[74, 10], [81, 15], [76, 21], [64, 15], [70, 23]], smokes: [[74, 23], [65, 20], [74, 11]] },
      },
      stage: { A: [[9, 34], [7, 50], [33, 22]], B: [[80, 33], [74, 47], [58, 25]] },
      mid: [[45, 30], [45, 39], [37, 50]],
      doors: [[7, 30, 11, 30], [28, 21, 29, 24], [72, 25, 76, 25], [61, 19, 61, 22], [62, 12, 63, 12], [34, 55, 38, 55], [52, 55, 56, 55], [34, 61, 38, 61], [52, 61, 56, 61],
        [41, 42, 48, 42], [30, 33, 35, 33], [55, 33, 60, 33], [41, 33, 48, 33], [61, 28, 61, 31], [71, 28, 71, 31], [24, 8, 29, 8], [62, 8, 66, 8], [43, 15, 47, 15],
        [30, 63, 31, 66], [59, 63, 60, 66], [34, 71, 37, 71], [53, 71, 56, 71], [42, 76, 48, 76]],
      surf: [['agua', 32, 37, 58, 41, 0], ['metal', 41, 37, 48, 41, 1], ['metal', 64, 10, 84, 13, 1], ['metal', 5, 12, 7, 17, 1],
        ['grava', 5, 31, 15, 70], ['madera', 80, 27, 84, 61], ['baldosa', 24, 2, 37, 11], ['baldosa', 38, 2, 52, 7], ['metal', 61, 27, 71, 31],
        ['metal', 34, 71, 56, 76], ['agua', 20, 18, 21, 19, 0], ['agua', 33, 66, 35, 67, 0], ['agua', 73, 46, 74, 47, 0]],
      lights: [[65, 14, 0xffc86a, 4, 6], [73, 14, 0xffc86a, 4, 6], [79, 14, 0xffc86a, 4, 6], [67, 21, 0xffc86a, 4, 6], [73, 21, 0xffc86a, 4, 6], [79, 21, 0xffc86a, 4, 6],
        [66, 29, 0xffe8b0, 3], [37, 52, 0xbfe8ff, 3], [52, 48, 0xbfe8ff, 3], [45, 17, 0xffe8b0, 3], [45, 7, 0xfff0d0, 6], [45, 79, 0xfff0d0, 6], [31, 3, 0xffe8b0, 4],
        [45, 73, 0xffe8b0, 4], [36, 58, 0xbfe8ff, 3], [54, 58, 0xbfe8ff, 3]],
      roofs: [[62, 10, 84, 26, 6.5, 'nave']],
      props: { cranes: [[3, 6], [86, 34], [86, 66]], ship: [92, 48] },
    };
  }

  // ---------------- CÚSPIDE: azotea corporativa al atardecer ----------------
  // Azotea grande pero partida: el vestíbulo de los defensores sale por dos puertas laterales frente al lucernario,
  // la salida atacante choca con la sala de bombas, la franja sur se parte en tres patios con puertas desfasadas y las
  // cornisas tienen depósitos en zigzag; desde ninguna base se ve el medio.
  {
    const M = G(86, 86), f = M.f;
    // azotea abierta: todo es suelo salvo lo que se cierra; el borde es un pretil (muro bajo) con la ciudad debajo
    f(2, 2, 83, 83, '.'); f(0, 0, 85, 1, 'l'); f(0, 84, 85, 85, 'l'); f(0, 0, 1, 85, 'l'); f(84, 0, 85, 85, 'l');
    f(36, 32, 50, 46, '#');                                                  // núcleo: ascensores y escaleras
    // base defensora (vestíbulo de ascensores, sale por dos puertas laterales) y lucernario delante
    f(30, 2, 56, 3, '#'); f(30, 4, 34, 10, '#'); f(52, 4, 56, 10, '#'); f(35, 4, 51, 8, 'd'); f(35, 10, 51, 10, '#'); f(35, 10, 37, 10, '.'); f(49, 10, 51, 10, '.');
    f(34, 13, 51, 25, '#');
    // base atacante (montacargas): sale por un pasillo corto a la sala de bombas; esquinas sur cerradas (climatización)
    f(2, 76, 83, 83, '#'); f(35, 78, 51, 82, 'a'); f(28, 74, 39, 75, '#'); f(47, 74, 56, 75, '#'); f(40, 74, 46, 77, '.');
    // sitio A: helipuerto (noroeste) y sitio B: jardín (noreste), cada uno con un enlace al medio y una puerta al sur
    f(6, 10, 26, 30, 'A'); f(27, 4, 29, 33, '#'); f(27, 17, 29, 21, '.'); f(2, 31, 26, 33, '#'); f(5, 31, 11, 33, '.'); f(15, 4, 29, 6, '#'); f(20, 4, 26, 6, '.');
    f(59, 10, 79, 30, 'B'); f(56, 4, 58, 33, '#'); f(56, 17, 58, 21, '.'); f(59, 31, 83, 33, '#'); f(74, 31, 80, 33, '.'); f(56, 4, 70, 6, '#'); f(59, 4, 65, 6, '.');
    // cornisas oeste y este, bloques laterales con un pasaje cada uno y pasarelas alrededor del núcleo
    f(2, 34, 3, 62, 'l'); f(82, 34, 83, 62, 'l');
    f(16, 34, 29, 62, '#'); f(57, 34, 69, 62, '#'); f(16, 42, 29, 46, '.'); f(57, 52, 69, 56, '.');
    f(30, 30, 35, 48, '.'); f(51, 30, 56, 48, '.'); f(30, 49, 56, 62, '.');
    // quiebros en las pasarelas (sin línea recta desde la plaza norte) y puertas sur de 7,5 m con cobertura delante
    f(30, 37, 33, 38, '#'); f(32, 42, 35, 43, '#'); f(53, 37, 56, 38, '#'); f(51, 42, 54, 43, '#');
    f(5, 31, 6, 33, '#'); f(79, 31, 80, 33, '#'); f(5, 37, 6, 38, 'c'); f(79, 37, 80, 38, 'c');
    // depósitos de agua en zigzag en las cornisas (ninguna línea recta de la franja sur a los sitios)
    f(9, 36, 15, 41, 'v'); f(4, 48, 11, 53, 'v'); f(70, 36, 76, 41, 'v'); f(74, 48, 81, 53, 'v');
    // franja sur partida en tres: paneles oeste, salida y paneles este, unidas por puertas desfasadas; los climatizadores
    // solo se abren a la salida por una boca, y las casetas tapan las puertas y la boca
    f(26, 63, 27, 75, '#'); f(26, 64, 27, 66, '.'); f(57, 63, 58, 75, '#'); f(57, 68, 58, 70, '.');
    f(30, 62, 56, 62, '#'); f(33, 62, 38, 62, '.');
    f(36, 68, 49, 70, 'v'); f(30, 63, 32, 67, 'v'); f(49, 63, 52, 67, 'v'); f(53, 70, 56, 73, 'v');
    // medio sur: sala de máquinas entre los climatizadores
    f(40, 51, 45, 58, 'v'); f(45, 47, 50, 50, 'v');
    // helipuerto: torre de control (cielo de A), carro de combustible y luces de pista
    f(6, 10, 9, 12, '5'); f(10, 10, 10, 12, '4'); f(11, 10, 11, 12, '3'); f(12, 10, 12, 12, '2'); f(13, 10, 13, 12, '1');
    f(13, 19, 17, 20, 'h'); f(20, 15, 22, 15, 'l'); f(19, 25, 20, 26, 'c'); f(7, 25, 11, 26, 'v');                                                  // caseta del combustible f(24, 22, 25, 23, 'c');
    f(2, 2, 13, 6, '#'); f(72, 2, 83, 6, '#');                               // hangar del helicóptero y almacén de la terraza   // helicóptero aparcado en la H
    // jardín: setos, pabellón de cristal (pilares) y maceteros
    f(62, 13, 66, 13, 'l'); f(72, 26, 77, 26, 'l'); f(77, 14, 79, 16, 'v'); f(76, 17, 76, 19, 'l'); f(64, 21, 65, 22, '#'); f(70, 17, 71, 18, '#'); f(60, 27, 61, 28, 'c'); f(78, 24, 79, 25, 'c');
    f(67, 23, 70, 24, 'v'); f(73, 19, 74, 20, 'c'); f(73, 28, 77, 29, 'v');                          // caseta de jardinería y macetero
    // antenas (plaza norte) y climatizadores (medio sur)
    f(30, 15, 31, 16, '#'); f(54, 15, 55, 16, '#'); f(31, 27, 32, 28, '#'); f(53, 27, 54, 28, '#'); f(42, 27, 44, 27, 'l'); f(37, 29, 38, 30, 'c'); f(46, 29, 47, 30, 'c');
    f(35, 58, 36, 59, 'c'); f(50, 52, 51, 53, 'c'); f(48, 59, 50, 59, 'l'); f(32, 51, 33, 52, 'c');
    // cornisas: conductos y cajas
    f(13, 46, 14, 47, 'c'); f(10, 59, 12, 59, 'l'); f(71, 45, 72, 46, 'c'); f(73, 59, 75, 59, 'l');
    // azotea sur: paneles solares, casetas y cobertura para la salida atacante
    f(18, 66, 19, 67, 'c'); f(34, 65, 35, 66, 'c'); f(54, 64, 55, 65, 'c'); f(66, 66, 67, 67, 'c'); f(12, 72, 13, 73, 'c'); f(73, 72, 74, 73, 'c');
    f(4, 65, 10, 65, 'l'); f(4, 68, 10, 68, 'l'); f(75, 65, 81, 65, 'l'); f(75, 68, 81, 68, 'l'); f(30, 73, 32, 73, 'l');
    D.tacRaw.cuspide = {
      rows: M.rows(),
      zones: [['Base defensora', 35, 4, 51, 9], ['Plaza norte', 30, 11, 55, 31], ['Lucernario', 34, 11, 51, 25], ['Hangar', 2, 2, 29, 9], ['Sitio A', 2, 10, 26, 30], ['Torre de control', 6, 10, 13, 12],
        ['Enlace A', 27, 17, 29, 21], ['Puerta sur A', 5, 31, 11, 33], ['Cornisa oeste', 2, 34, 15, 62], ['Pasaje oeste', 16, 42, 29, 46], ['Pasarela oeste', 30, 30, 35, 48],
        ['Pasarela este', 51, 30, 56, 48], ['Climatizadores', 30, 47, 56, 62], ['Pasaje este', 57, 52, 69, 56], ['Cornisa este', 70, 34, 83, 62],
        ['Puerta sur B', 74, 31, 80, 33], ['Enlace B', 56, 17, 58, 21], ['Sitio B', 59, 10, 83, 30], ['Pabellón', 63, 16, 72, 23], ['Terraza', 57, 2, 83, 9],
        ['Paneles oeste', 2, 63, 29, 75], ['Salida', 30, 63, 56, 74], ['Sala de bombas', 36, 67, 50, 74], ['Paneles este', 57, 63, 83, 75], ['Base atacante', 35, 76, 51, 81]],
      sites: {
        A: { entries: [[9, 31], [28, 19]], holds: [[7, 11], [24, 12], [4, 20], [12, 23], [10, 7]], smokes: [[9, 28], [26, 19], [8, 12]] },
        B: { entries: [[76, 31], [57, 19]], holds: [[62, 12], [81, 12], [70, 15], [65, 25], [74, 7]], smokes: [[76, 30], [60, 19], [70, 14]] },
      },
      stage: { A: [[13, 49], [22, 44], [12, 60]], B: [[72, 49], [63, 54], [78, 60]] },
      mid: [[43, 29], [48, 58], [33, 40]],
      doors: [[7, 32, 11, 32], [28, 17, 28, 21], [74, 32, 78, 32], [57, 17, 57, 21], [35, 10, 37, 10], [49, 10, 51, 10], [38, 75, 48, 75], [16, 42, 16, 46], [29, 42, 29, 46],
        [57, 52, 57, 56], [69, 52, 69, 56], [20, 5, 26, 5], [59, 5, 65, 5], [26, 69, 29, 69], [57, 68, 60, 68]],
      surf: [['metal', 6, 10, 26, 30], ['metal', 6, 10, 13, 12, 1], ['hierba', 59, 10, 79, 30], ['madera', 59, 19, 79, 20], ['madera', 63, 16, 72, 23],
        ['metal', 30, 30, 35, 48], ['metal', 51, 30, 56, 48], ['grava', 2, 34, 15, 62], ['grava', 70, 34, 83, 62], ['grava', 2, 63, 83, 74],
        ['baldosa', 35, 4, 51, 9], ['baldosa', 35, 76, 51, 81], ['hierba', 2, 2, 14, 3], ['agua', 66, 26, 68, 27, 0], ['agua', 44, 64, 46, 65, 0]],
      lights: [[16, 20, 0x8affc0, 8], [7, 11, 0xffe2b0, 3, 2.4], [43, 31, 0xff4d3d, 6, 5], [43, 47, 0xff4d3d, 6, 5], [35, 39, 0xffb24a, 4], [51, 39, 0xffb24a, 4],
        [66, 15, 0xffd49a, 4], [74, 22, 0xffd49a, 4], [62, 27, 0xffd49a, 3], [80, 16, 0xffd49a, 3], [43, 6, 0xfff0d0, 7], [43, 78, 0xfff0d0, 6],
        [43, 58, 0x9ff2ff, 4], [43, 66, 0xffb24a, 4], [10, 48, 0xffb24a, 3], [76, 48, 0xffb24a, 3], [43, 12, 0x9ff2ff, 4], [32, 18, 0xffd49a, 3], [54, 18, 0xffd49a, 3]],
      roofs: [],
      props: { tower: [43, 39], helipad: [16, 20] },
      open: 1,
    };
  }
}
