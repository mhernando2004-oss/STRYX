/* ===== Ctrl+W (agacharse + avanzar) no debe cerrar la pestaña =====
   El navegador no deja que una página anule Ctrl+W en una ventana normal, así que:
   1) en pantalla completa se bloquea el teclado (Keyboard Lock): Ctrl+W, Ctrl+Q, Ctrl+T... llegan al juego y no al navegador;
   2) al entrar en partida se pasa a pantalla completa con ese bloqueo (se puede desactivar en Ajustes);
   3) si aun así se pulsa fuera de pantalla completa, el navegador pregunta antes de cerrar y la partida sigue al cancelar. */
const Teclado = {
  enPartida() { return typeof G !== 'undefined' && (G.state === 'playing' || G.state === 'paused'); },
  async bloquear() { try { if (document.fullscreenElement && navigator.keyboard && navigator.keyboard.lock) { await navigator.keyboard.lock(); this.lock = true; } } catch (e) { this.lock = false; } },
  soltar() { try { if (navigator.keyboard && navigator.keyboard.unlock) navigator.keyboard.unlock(); } catch (e) { } this.lock = false; },
  completa() { try { if (P.settings.lockKeys === false || document.fullscreenElement || !document.documentElement.requestFullscreen) return this.bloquear(); document.documentElement.requestFullscreen({ navigationUI: 'hide' }).then(() => this.bloquear()).catch(() => { }); } catch (e) { } },
  limpiar() { if (typeof Input !== 'undefined' && Input.keys) for (const k in Input.keys) Input.keys[k] = false; },
};
document.addEventListener('fullscreenchange', () => { if (document.fullscreenElement) Teclado.bloquear(); else Teclado.soltar(); });
// pregunta antes de cerrar o recargar mientras hay partida (Ctrl+W, Ctrl+R, cerrar pestaña)
addEventListener('beforeunload', e => { if (!Teclado.enPartida()) return; e.preventDefault(); e.returnValue = ''; Teclado.limpiar(); setTimeout(() => Teclado.limpiar(), 50); return ''; });
// al volver de un diálogo o de otra ventana no se quedan teclas pegadas (Ctrl y W seguirían pulsadas)
addEventListener('blur', () => Teclado.limpiar()); addEventListener('focus', () => Teclado.limpiar());
// con el teclado bloqueado, Ctrl+W y compañía son del juego: que el navegador no haga nada con ellas
addEventListener('keydown', e => { if (Teclado.enPartida() && (e.ctrlKey || e.metaKey) && /^Key[WQTNR]$/.test(e.code)) e.preventDefault(); }, true);
// al empezar una partida, pantalla completa con el teclado bloqueado
{ const d0 = Game.deploy; Game.deploy = function () { if (P.settings.lockKeys !== false && !G.noLock) Teclado.completa(); return d0.apply(this, arguments); }; }
