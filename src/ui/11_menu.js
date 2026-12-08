/* ===== Escenario 3D del menú y pantallas ===== */
const Stage = {
  scene: null, cam: null, holder: null, kind: '',
  init() {
    const s = this.scene = new THREE.Scene(); s.background = new THREE.Color(0x0a0d11); s.fog = new THREE.Fog(0x0a0d11, 5, 16);
    this.cam = new THREE.PerspectiveCamera(34, innerWidth / innerHeight, 0.1, 40); this.cam.position.set(0, 1.3, 6.1); this.cam.lookAt(0, 0.98, 0);
    s.add(new THREE.HemisphereLight(0xbfd4ff, 0x2a3038, 0.45));
    const k = new THREE.SpotLight(0xfff2e0, 3.2, 16, 0.5, 0.6, 1.2); k.position.set(2.5, 5.5, 4.5); k.castShadow = true; k.shadow.mapSize.set(1024, 1024); k.shadow.bias = -0.0004; s.add(k); s.add(k.target);
    const rim = new THREE.PointLight(0xd9f74a, 5, 9, 2); rim.position.set(-2.2, 2.4, -1.8); s.add(rim);
    const rim2 = new THREE.PointLight(0x4db8ff, 3, 9, 2); rim2.position.set(2.4, 1.6, -2); s.add(rim2);
    const fl = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.9, 0.12, 64), new THREE.MeshStandardMaterial({ color: LC(0x1a1f26), roughness: 0.35, metalness: 0.6 })); fl.position.y = -0.06; fl.receiveShadow = true; s.add(fl);
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.72, 1.78, 96), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 2.2, 0.3), side: THREE.DoubleSide, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.005; s.add(ring);
    const gnd = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: LC(0x0c0f13), roughness: 0.6, metalness: 0.2 })); gnd.rotation.x = -Math.PI / 2; gnd.position.y = -0.12; gnd.receiveShadow = true; s.add(gnd);
    const bm = new THREE.MeshStandardMaterial({ color: LC(0x141920), roughness: 0.8 }), lm = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.2, 1.5, 0.3), toneMapped: false });
    for (let i = 0; i < 9; i++) { const h = 1.5 + ((i * 7) % 5), b = new THREE.Mesh(new THREE.BoxGeometry(1.6, h, 1.6), bm); b.position.set(-9 + i * 2.3, h / 2 - 0.1, -6 - (i % 3) * 1.6); s.add(b); if (i % 2) { const l = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.04, 1.62), lm); l.position.set(b.position.x, h * 0.7, b.position.z); s.add(l); } }
    this.holder = new THREE.Group(); s.add(this.holder);
  },
  clear() { if (this.rig) { Rig.dispose(this.rig); this.rig = null; } while (this.holder.children.length) this.holder.remove(this.holder.children[0]); },
  operator() {
    this.clear(); const op = D.ops[P.operator] || D.ops.recluta, c = P.classes[P.activeClass], wid = Prog.unlocked(c.primary) ? c.primary : 'kestrel';
    if (Assets.ready) {
      const r = this.rig = Rig.make(Rig.palFor(P.operator)); if (r.gun) r.holder.remove(r.gun);
      r.gun = Models.weapon(wid, P.weapons[wid].camo, P.weapons[wid].att); r.gun.traverse(o => { if (o.isMesh) o.castShadow = true; }); r.holder.add(r.gun);
      this.holder.add(r.outer); this.holder.position.set(0, 0, 0); this.kind = 'op'; return;
    }
    this.rig = null;
    const m = Models.soldier(op, false); m.traverse(o => { if (o.material && o.material.isMeshStandardMaterial) o.material.envMapIntensity = 0.4; }); const w = Models.weapon(wid, P.weapons[wid].camo, P.weapons[wid].att); w.position.set(0.15, 1.2, -0.2); w.scale.setScalar(1.15); m.userData.up.add(w); w.traverse(o => { o.castShadow = true; });
    this.holder.add(m); this.holder.position.set(0, 0, 0); this.kind = 'op';
  },
  weapon(wid) {
    this.clear(); const w = Models.weapon(wid, P.weapons[wid].camo, P.weapons[wid].att), s = D.weapons[wid].sh, g = new THREE.Group();
    w.position.set(0, -0.04, (s.len + s.bar - s.stock) / 2); g.add(w); g.scale.setScalar(D.weapons[wid].cls === 'pi' ? 5.5 : 3.5);
    this.holder.add(g); this.holder.position.set(0, 1.15, 0); this.kind = 'w';
  },
  resize() { const w = innerWidth, h = innerHeight; this.cam.aspect = w / h; if (w > 980) this.cam.setViewOffset(w, h, -w * 0.21, 0, w, h); else this.cam.clearViewOffset(); this.cam.updateProjectionMatrix(); },
  update(t) { if (this.rig && this.kind === 'op') { G.now = t; Rig.pose(this.rig, { speed: 0, anim: 0, pitch: Math.sin(t * 0.7) * 0.03 }); }
    this.holder.rotation.y = this.kind === 'op' ? 0.45 + Math.sin(t * 0.45) * 0.4 + Math.PI : -1.25 + Math.sin(t * 0.5) * 0.75; },
};

const MICON = {
  tdm: '<svg viewBox="0 0 24 24"><path d="M4 20 20 4M14 4h6v6M4 4l6 6M15 15l5 5M18 20h2v-2"/></svg>',
  dom: '<svg viewBox="0 0 24 24"><path d="M5 21V4M5 4h11l-2 4 2 4H5"/></svg>',
  ffa: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="7"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/></svg>',
  kc: '<svg viewBox="0 0 24 24"><rect x="7" y="3" width="10" height="15" rx="2"/><circle cx="12" cy="7" r="1.3"/><path d="M12 18v3"/></svg>',
  zom: '<svg viewBox="0 0 24 24"><path d="M6 10a6 6 0 1 1 12 0v4l-2 2v4H8v-4l-2-2z"/><circle cx="9.5" cy="11" r="1.4"/><circle cx="14.5" cy="11" r="1.4"/></svg>',
  gun: '<svg viewBox="0 0 24 24"><path d="M3 9h15l3 2v2H9l-1 6H5l1-6H3z"/></svg>',
};
