// Input: keyboard (WASD / arrows, Shift sprint, Space shoot, E pass, R restart, M mute)
// plus a mouse that aims, clicks to shoot and right-clicks to pass.

export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.mouse = { x: 0, y: 0, down: false };
    this.shootPressed = false;
    this.passPressed = false;
    this.anyPressed = false;

    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      if (!e.repeat) {
        if (e.code === 'Space' || e.code === 'KeyJ') this.shootPressed = true;
        if (e.code === 'KeyE' || e.code === 'KeyK') this.passPressed = true;
        this.anyPressed = true;
      }
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear());

    const toLogical = (e) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) / rect.width) * 1280,
        y: ((e.clientY - rect.top) / rect.height) * 720,
      };
    };
    canvas.addEventListener('mousemove', (e) => { this.mouse = { ...this.mouse, ...toLogical(e) }; });
    canvas.addEventListener('mousedown', (e) => {
      this.anyPressed = true;
      if (e.button === 0) { this.mouse.down = true; this.shootPressed = true; }
      if (e.button === 2) this.passPressed = true;
    });
    window.addEventListener('mouseup', (e) => { if (e.button === 0) this.mouse.down = false; });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  axis() {
    const k = this.keys;
    let x = 0;
    let y = 0;
    if (k.has('KeyA') || k.has('ArrowLeft')) x -= 1;
    if (k.has('KeyD') || k.has('ArrowRight')) x += 1;
    if (k.has('KeyW') || k.has('ArrowUp')) y -= 1;
    if (k.has('KeyS') || k.has('ArrowDown')) y += 1;
    if (x !== 0 && y !== 0) { x *= Math.SQRT1_2; y *= Math.SQRT1_2; }
    return { x, y };
  }

  get sprint() { return this.keys.has('ShiftLeft') || this.keys.has('ShiftRight'); }
  get restart() { return this.keys.has('KeyR'); }
  get mute() { return this.keys.has('KeyM'); }

  consume() {
    const out = { shoot: this.shootPressed, pass: this.passPressed, any: this.anyPressed };
    this.shootPressed = false;
    this.passPressed = false;
    this.anyPressed = false;
    return out;
  }
}
