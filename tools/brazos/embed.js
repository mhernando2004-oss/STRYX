// Mete brazos.glb (salida de brazos.py) en el código del juego como base64
const fs = require('fs'), path = require('path');
const b = fs.readFileSync('/home/claude/assets/out/brazos.glb');
fs.writeFileSync(path.join(__dirname, '../../src/player/57a_brazos_glb.js'), '/* Brazos de primera persona (tools/brazos/brazos.py, Blender) */\nconst BRAZOS_GLB = \'' + b.toString('base64') + '\';\n');
console.log('brazos.glb', b.length, 'bytes ->', Math.round(b.length * 4 / 3 / 1024), 'KB en base64');
// coreografía (tools/brazos/animaciones.py)
{ const a = fs.readFileSync('/home/claude/assets/out/anim_fp.glb'), c = fs.readFileSync(path.join(__dirname, 'clips.json'), 'utf8');
  fs.writeFileSync(path.join(__dirname, '../../src/player/57c_anim_glb.js'), '/* Coreografía de primera persona (tools/brazos/animaciones.py, Blender) */\nconst ANIM_FP_GLB = \'' + a.toString('base64') + '\';\nconst ANIM_FP_CLIPS = ' + c + ';\n');
  console.log('anim_fp.glb', a.length, 'bytes'); }
