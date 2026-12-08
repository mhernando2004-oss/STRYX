/* ===== Arranque ===== */
window.__stryx = { G, Pl, Match, Game, HUD, World, Bots, Menu, Snd, FX, Assets, Rig, Icons, Stage, Tac, Abil, TacAI, AgentSel, Rank, get P() { return P; } };
window.addEventListener('DOMContentLoaded', () => { try { Game.init(); } catch (e) { console.error(e); const m = document.getElementById('fatal'); if (m) { m.textContent = 'No se ha podido iniciar el juego: ' + e.message; m.classList.remove('hidden'); } } });
