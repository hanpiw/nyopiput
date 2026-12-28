// Keyboard dan layar sentuh menjadi satu masukan: gas, rem, belok (-1 kiri .. 1 kanan).
export function makeInput({ onKey, peka = () => 1 }) {
  const keys = new Set(), touch = { gas: false, brake: false, steer: 0 };
  const el = id => document.getElementById(id);
  addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey) return; if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); if (!e.repeat) { keys.add(e.code); onKey(e.code); } });
  addEventListener('keyup', e => keys.delete(e.code));
  addEventListener('blur', () => { keys.clear(); touch.gas = touch.brake = false; touch.steer = 0; });
  for (const id of ['gas', 'brake']) {
    const b = el(id), set = v => e => { e.preventDefault(); touch[id] = v; b.classList.toggle('on', v); if (v) b.setPointerCapture(e.pointerId); };
    b.addEventListener('pointerdown', set(true)); b.addEventListener('pointerup', set(false)); b.addEventListener('pointercancel', set(false));
  }
  const pad = el('pad'), knob = el('knob'); let id = null;
  const move = e => { if (e.pointerId !== id) return; const r = pad.getBoundingClientRect(), t = layar.putar, half = (t ? r.height : r.width) / 2 - 36, d = Math.max(-1, Math.min(1, (t ? e.clientY - r.top - r.height / 2 : e.clientX - r.left - r.width / 2) / half)); touch.steer = Math.sign(d) * Math.abs(d) ** (1.4 / peka()); knob.style.transform = `translateX(${d * half}px)`; };
  const end = e => { if (e.pointerId === id) { id = null; touch.steer = 0; knob.style.transform = ''; } };
  pad.addEventListener('pointerdown', e => { e.preventDefault(); id = e.pointerId; pad.setPointerCapture(id); move(e); });
  pad.addEventListener('pointermove', move); pad.addEventListener('pointerup', end); pad.addEventListener('pointercancel', end);
  addEventListener('contextmenu', e => e.preventDefault());
  const k = (...c) => c.some(x => keys.has(x));
  return () => ({ gas: touch.gas || k('KeyW', 'ArrowUp'), brake: touch.brake || k('KeyS', 'ArrowDown'), steer: Math.max(-1, Math.min(1, touch.steer + k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'))) });
}
