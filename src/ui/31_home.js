/* ===== Fondo del menú principal: azotea al atardecer sobre una ciudad enorme en 3D (ventanas encendidas, neones de los
   patrocinadores, focos barriendo el cielo, polvo en el aire y luz de contra). Se pinta con el mismo acabado que el juego ===== */
const Home = {
  build() {
    const g = new THREE.Group(); g.name = 'homeSet';
    const sunDir = new THREE.Vector3(-0.62, 0.55, 0.42).normalize();
    // cielo de atardecer con ciudad lejana pintada
    const skyMap = Look.sky({ skyTop: 0x0f9db5, sky: 0xc4f3ec, sun: 0xfff1c9, sunDir: [-0.2, 0.3, -1], grad: [0.4, 0.47], cloudBand: [0.38, 0.1] });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 24), new THREE.MeshBasicMaterial({ map: skyMap, side: THREE.BackSide, fog: false, depthWrite: false }));
    dome.renderOrder = -10; dome.rotation.y = 0; g.add(dome); this.dome = dome;

    // ciudad: manzanas de rascacielos con fachadas de ventanas (procedurales, en coordenadas del mundo: nunca se estiran)
    const geo = new THREE.BoxGeometry(1, 1, 1); geo.translate(0, 0.5, 0);
    // luz propia (sin las luces de la escena): contraluz del sol del atardecer, cielo frío en las caras en sombra y ventanas encendidas
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    mat.onBeforeCompile = sh => {
      sh.uniforms.sunD = { value: sunDir.clone() };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vFU; varying float vFR; varying vec2 vSeed; varying float vFD; varying vec3 vFN;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          { mat4 im = mat4(1.0);
            #ifdef USE_INSTANCING
            im = instanceMatrix;
            #endif
            vec4 fw = modelMatrix * im * vec4(transformed, 1.0); vec3 fn = normalize(mat3(modelMatrix) * mat3(im) * normal); vFN = fn;
            vFR = step(0.5, fn.y); vFU = (abs(fn.x) > 0.5 ? vec2(fw.z, fw.y) : vec2(fw.x, fw.y)) / vec2(2.4, 3.6); vSeed = (modelMatrix * im * vec4(0.0, 0.0, 0.0, 1.0)).xz; vFD = length(fw.xyz - cameraPosition); }`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 sunD; varying vec2 vFU; varying float vFR; varying vec2 vSeed; varying float vFD; varying vec3 vFN;\nfloat hs(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }')
        .replace('#include <map_fragment>', `
          float bt = hs(floor(vSeed * 0.37)); vec3 wall = mix(vec3(0.86, 0.8, 0.68), vec3(0.74, 0.64, 0.5), bt); if (hs(floor(vSeed * 0.21) + 3.0) > 0.78) wall = vec3(0.62, 0.8, 0.84);
          vec2 cell = floor(vFU), f = fract(vFU); float win = step(0.16, f.x) * step(f.x, 0.84) * step(0.22, f.y) * step(f.y, 0.82) * (1.0 - vFR);
          float far = smoothstep(220.0, 520.0, vFD); win = mix(win, 0.55 * (1.0 - vFR), far);
          float band = step(0.5, fract(vFU.y * 0.125 + bt)) * 0.08;
          vec3 alb = mix(wall * (1.0 - band), vec3(0.1, 0.24, 0.3), win);
          vec3 n = normalize(vFN); float lit = step(0.02, dot(n, sunD)); vec3 tone = mix(n.y > 0.5 ? vec3(0.72, 0.74, 0.92) : vec3(0.52, 0.56, 0.84), vec3(1.05, 0.98, 0.88), lit);
          diffuseColor.rgb = alb * tone;
          float wl = step(0.86 - bt * 0.08, hs(cell + vSeed)) * win; vec3 wc = mix(vec3(1.0, 0.75, 0.4), vec3(0.6, 0.9, 1.0), step(0.6, hs(cell.yx + vSeed * 1.7)));
          vec3 emis = wc * wl * 0.35 + vec3(0.55, 0.85, 0.9) * win * 0.08 * (1.0 - far);`)
        .replace('vec3 outgoingLight = reflectedLight.indirectDiffuse;', 'vec3 outgoingLight = reflectedLight.indirectDiffuse + emis;');
    };
    mat.customProgramCacheKey = () => 'homefac';
    let sd = 4242; const R = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
    // las alturas se limitan según el ángulo desde la cámara: hueco de cielo en el centro (sobre el personaje) y torres altas a los lados
    const list = [], add = (x, z, w, d, top) => { const dd = Math.max(1, 5.6 - z), sd = Math.abs(x) / dd, ang = (1.5 + 15 * Math.min(1, Math.max(0, (sd - 0.1) / 0.32))) * Math.PI / 180; top = Math.min(top, 1.5 + dd * Math.tan(ang)); list.push([x, z, w, d, top + 120]); };
    // cerca (30-90 m): manzanas bajas por debajo de la azotea; media distancia (90-260 m): edificios que asoman un poco sobre el horizonte;
    // lejos (260-700 m): torres altas y separadas que recortan el cielo del atardecer
    for (let z = -30; z > -90; z -= 13) for (let x = -80; x <= 80; x += 13) if (R() > 0.15) add(x + (R() - 0.5) * 5, z + (R() - 0.5) * 4, 7 + R() * 6, 7 + R() * 6, -26 + R() * 18 - (Math.abs(x) < 20 ? 6 : 0));
    for (let z = -95; z > -260; z -= 20) for (let x = -160; x <= 160; x += 20) if (R() > 0.3) add(x + (R() - 0.5) * 9, z + (R() - 0.5) * 8, 9 + R() * 9, 9 + R() * 9, -20 + R() * 26 + (R() < 0.12 ? 14 + R() * 22 : 0));
    for (let i = 0; i < 46; i++) { const z = -280 - R() * 420, x = (R() - 0.5) * 900 * (0.5 - z / 1400), side = Math.abs(x) / -z; const h = (side > 0.22 ? 30 + R() * 110 : 8 + R() * 34), w = 12 + R() * 16; add(x, z, w, w * (0.7 + R() * 0.6), h); if (R() < 0.45) add(x, z, w * 0.6, w * 0.6, h + 8 + R() * (side > 0.22 ? 40 : 10)); }
    const im = new THREE.InstancedMesh(geo, mat, list.length), M = new THREE.Matrix4();
    list.forEach((b, i) => { M.makeScale(b[2], b[4], b[3]); M.setPosition(b[0], -120, b[1]); im.setMatrixAt(i, M); });
    im.instanceMatrix.needsUpdate = true; im.frustumCulled = false; g.add(im); this.city = im;
    // luces rojas de las antenas en lo alto de las torres
    const beacons = [], bpos = []; list.forEach(b => { if (b[4] - 120 > 10 && R() < 0.6) bpos.push(b[0], b[4] - 120 + 1.5, b[1]); });
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(bpos, 3));
    this.beacon = new THREE.Points(bg, new THREE.PointsMaterial({ map: FX.softTex(), color: new THREE.Color(3, 0.5, 0.4), size: 2.4, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false }));
    g.add(this.beacon); beacons.push(this.beacon);
    // azotea: suelo de hormigón, peto con remate, máquinas de aire, chimeneas de ventilación, mástil y focos
    const T = ESTILO.pintar('baldosa').clone(); T.needsUpdate = true; const roofM = Toon.mat({ map: T, color: LC(0xd9cfbd) });
    const roof = new THREE.Mesh(new THREE.PlaneGeometry(40, 16), roofM); roof.rotation.x = -Math.PI / 2; roof.position.set(0, 0, 3); roof.receiveShadow = true; g.add(roof);
    { const uv = roof.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 16, uv.getY(i) * 6.4); }
    const wallT = ESTILO.pintar('hormigon').clone(); wallT.needsUpdate = true; const wallM = Toon.mat({ map: wallT, color: LC(0xe8dcc4) });
    const box = (w, h, d, x, y, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; g.add(b); return b; };
    // peto bajo de hormigón con barandilla de cristal (deja ver la ciudad)
    box(40, 0.55, 0.35, 0, 0.275, -5, wallM); const railM = Toon.mat({ color: LC(0x3d4350) });
    box(40.2, 0.06, 0.4, 0, 0.58, -5, railM); box(40.2, 0.05, 0.08, 0, 1.12, -5, railM);
    const glassM = new THREE.MeshBasicMaterial({ color: LC(0xbff3f0), transparent: true, opacity: 0.16, depthWrite: false });
    for (let i = -10; i < 10; i++) { const gp = new THREE.Mesh(new THREE.PlaneGeometry(1.94, 0.5), glassM); gp.position.set(i * 2 + 1, 0.86, -4.95); g.add(gp); box(0.05, 0.56, 0.05, i * 2, 0.86, -5, railM); }
    const metal = Toon.mat({ color: LC(0xc9cdd2) }), dark = Toon.mat({ color: LC(0x3a3f4a) });
    const ac = (x, z, ry) => { const u = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.0, 1.1), metal); b.position.y = 0.5; const f = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.04, 24), dark); f.position.set(0.2, 1.01, 0); const gr = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.6, 0.02), dark); gr.position.set(-0.4, 0.5, 0.56);
      [b, f, gr].forEach(m => { m.castShadow = m.receiveShadow = true; u.add(m); }); u.position.set(x, 0, z); u.rotation.y = ry; g.add(u); return u; };
    ac(-4.6, -3.7, 0.25); ac(4.9, -3.9, -0.3); ac(-7.2, -0.6, 1.2);
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 2.2, 16), metal); pipe.position.set(-4.2, 1.1, -3.9); pipe.castShadow = true; g.add(pipe);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.25, 16), dark); cap.position.set(-4.2, 2.3, -3.9); g.add(cap);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 6, 8), dark); mast.position.set(4.8, 3, -4.4); mast.castShadow = true; g.add(mast);
    const red = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 0.4, 0.3), toneMapped: false })); red.position.set(4.8, 6.05, -4.4); g.add(red); this.red = red;
    // cartel de neón de un patrocinador en el edificio de al lado
    const sign = this.neonSign('ZÉNIT', '#ff5a3c'); sign.position.set(-46, -4, -110); sign.rotation.y = 0.25; g.add(sign);
    const sign2 = this.neonSign('MAREA', '#38b6ff'); sign2.position.set(58, -8, -150); sign2.rotation.y = -0.3; g.add(sign2);
    // focos que barren el cielo
    this.beams = [];
    for (const [x, z, c] of [[-70, -160, 0x9fd8ff], [90, -210, 0xffd6a0]]) {
      const cg = new THREE.CylinderGeometry(0.6, 9, 260, 20, 1, true); cg.translate(0, 130, 0);
      const bm = new THREE.ShaderMaterial({ uniforms: { c: { value: new THREE.Color(c) } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
        vertexShader: 'varying float vY; varying vec3 vN; varying vec3 vV; void main(){ vY = position.y / 260.0; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
        fragmentShader: 'uniform vec3 c; varying float vY; varying vec3 vN; varying vec3 vV; void main(){ float e = pow(abs(dot(vN, vV)), 1.5); gl_FragColor = vec4(c * 0.22 * e * (1.0 - vY) * (1.0 - vY), 1.0); }' });
      const b = new THREE.Mesh(cg, bm); b.position.set(x, -40, z); b.frustumCulled = false; g.add(b); this.beams.push(b);
    }
    // polvo y motas iluminadas a contraluz
    const N = 160, pp = new Float32Array(N * 3); for (let i = 0; i < N; i++) { pp[i * 3] = (R() - 0.5) * 9; pp[i * 3 + 1] = R() * 4; pp[i * 3 + 2] = -3 + R() * 5; }
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
    this.dust = new THREE.Points(dg, new THREE.PointsMaterial({ map: FX.softTex(), color: new THREE.Color(1.6, 1.2, 0.8), size: 0.05, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    g.add(this.dust);
    // aviones lejanos con luces
    this.planes = []; for (let i = 0; i < 3; i++) { const p = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 3, 0, 0], 3)), new THREE.PointsMaterial({ map: FX.softTex(), color: new THREE.Color(3, 3, 3.2), size: 4, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false })); p.userData = { y: 60 + i * 35, z: -300 - i * 120, v: 6 + i * 3, o: i * 200 }; g.add(p); this.planes.push(p); }
    // luces: contraluz del sol (cálida), principal suave desde delante, relleno frío y cielo
    const key = this.key = new THREE.DirectionalLight(0xffe6c0, 1.0); key.position.copy(sunDir).multiplyScalar(12); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.02;
    const kc = key.shadow.camera; kc.left = -14; kc.right = 14; kc.top = 14; kc.bottom = -14; kc.near = 0.5; kc.far = 40; g.add(key); g.add(key.target);
    const hemi = new THREE.HemisphereLight(0x2cc6d6, 0xe8d6b2, 0.6); g.add(hemi);
    this.fog = new THREE.FogExp2(LC(0xc4f3ec), 0.0016);
    // reflejos: mapa de entorno a partir del cielo
    try { const es = new THREE.Scene(); es.add(new THREE.Mesh(dome.geometry, dome.material)); const pm = new THREE.PMREMGenerator(Game.renderer); this.env = pm.fromScene(es, 0.02).texture; pm.dispose(); } catch (e) { this.env = null; }
    return g;
  },
  neonSign(txt, col) {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 160; const x = cv.getContext('2d');
    x.fillStyle = 'rgba(8,10,14,0.92)'; x.fillRect(0, 0, 512, 160); x.strokeStyle = col; x.lineWidth = 8; x.strokeRect(10, 10, 492, 140);
    x.font = 'italic 900 110px "Barlow Condensed", Arial Narrow, Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = col; x.shadowBlur = 24; x.fillStyle = '#fff'; x.fillText(txt, 256, 86); x.fillStyle = col; x.globalAlpha = 0.6; x.fillText(txt, 256, 86);
    const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(16, 5), new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(2.2, 2.2, 2.2), toneMapped: false, fog: false })); return m;
  },
  update(t, dt) {
    if (this.dust) { const p = this.dust.geometry.attributes.position; for (let i = 0; i < p.count; i++) { let y = p.getY(i) + dt * (0.08 + (i % 7) * 0.02), x = p.getX(i) + Math.sin(t * 0.3 + i) * dt * 0.05; if (y > 4) y = 0; p.setXY(i, x, y); } p.needsUpdate = true; }
    if (this.red) this.red.visible = (t % 1.6) < 0.8;
    if (this.beacon) this.beacon.material.opacity = 0.55 + 0.45 * Math.max(0, Math.sin(t * 2.2));
    this.beams.forEach((b, i) => { b.rotation.z = Math.sin(t * 0.18 + i * 2.1) * 0.45; b.rotation.x = -0.25 + Math.cos(t * 0.13 + i) * 0.15; });
    this.planes.forEach(p => { const u = p.userData, x = ((t * u.v + u.o) % 900) - 450; p.position.set(x, u.y, u.z); p.material.opacity = (t * 1.3 + u.o) % 1 < 0.5 ? 1 : 0.35; });
  },
};
// escenario del inicio: personaje en la azotea con la ciudad detrás
Object.assign(Stage, {
  home() {
    this.clear(); if (!this.homeSet) { this.homeSet = Home.build(); this.scene.add(this.homeSet); }
    this.homeSet.visible = true; this.scene.background = null; this.scene.fog = Home.fog; this.scene.environment = Home.env;
    this.scene.children.forEach(o => { if (o.userData.lobbyDeco === undefined) o.userData.lobbyDeco = o !== this.homeSet && o !== this.holder; if (o.userData.lobbyDeco) o.visible = false; });
    const r = this.rig = Rig.make(Rig.palFor(P.operator, '#' + new THREE.Color(ESTILO.pal.equipo.aliado).getHexString())); const c = P.classes[P.activeClass], wid = (P.weapons[c.primary] && Prog.unlocked(c.primary)) ? c.primary : 'kestrel';
    r.gun = Models.weapon(wid, P.weapons[wid].camo); r.gun.traverse(o => { if (o.isMesh) o.castShadow = true; }); r.holder.add(r.gun);
    r.outer.position.set(0, 0, 0.4); r.outer.traverse(o => { if (o.isMesh) o.castShadow = true; }); this.holder.add(r.outer); this.holder.position.set(0, 0, 0); this.kind = 'home';
    this.cam.clearViewOffset(); this.cam.fov = 30; this.cam.near = 0.5; this.cam.far = 1500; this.cam.position.set(0.0, 1.45, 4.7); this.cam.lookAt(0, 1.18, 0); this.cam.aspect = innerWidth / innerHeight; this.cam.updateProjectionMatrix();
  },
  leaveHome() { if (this.homeSet) this.homeSet.visible = false; this.scene.environment = null; this.scene.background = new THREE.Color(0x0a0d11); this.scene.fog = new THREE.Fog(0x0a0d11, 5, 16); this.scene.children.forEach(o => { if (o.userData.lobbyDeco) o.visible = true; }); this.cam.far = 40; this.cam.fov = 34; this.cam.position.set(0, 1.3, 6.1); this.cam.lookAt(0, 0.98, 0); this.resize(); },
});
{ const up = Stage.update; Stage.update = function (t) {
  if (this.kind === 'home' && this.rig) { const dt = Math.min(0.05, t - (this._ht || t)); this._ht = t; G.now = t; Rig.pose(this.rig, { speed: 0, anim: 0, pitch: Math.sin(t * 0.6) * 0.04 }); this.holder.rotation.y = Math.PI + 0.28 + Math.sin(t * 0.25) * 0.05;
    Home.update(t, dt); this.cam.position.set(Math.sin(t * 0.11) * 0.1, 1.45 + Math.sin(t * 0.17) * 0.025, 4.7); this.cam.lookAt(0, 1.18, 0); return; }
  return up.call(this, t); }; }
