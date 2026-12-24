// Dados e comportamento do personagem Nilo.
class Player {
  constructor(x, y) {
    this.x = x; this.y = y;
    this.width = 30; this.height = 42;
    this.vx = 0; this.vy = 0;
    this.speed = 3.7; this.jumpPower = 11.5;
    this.onGround = false; this.facing = 1;
    this.invulnerable = 0;
  }
  update(keys, platforms, worldWidth) {
    this.vx = 0;
    if (keys.left) { this.vx = -this.speed; this.facing = -1; }
    if (keys.right) { this.vx = this.speed; this.facing = 1; }
    this.x += this.vx;
    this.x = Math.max(0, Math.min(worldWidth - this.width, this.x));

    this.vy += 0.55;
    if (this.vy > 13) this.vy = 13;
    this.y += this.vy;
    this.onGround = false;

    for (const p of platforms) {
      const overlapsX = this.x + this.width > p.x && this.x < p.x + p.width;
      const crossedTop = this.y + this.height >= p.y && this.y + this.height - this.vy <= p.y + 8;
      if (overlapsX && this.vy >= 0 && crossedTop) {
        this.y = p.y - this.height;
        this.vy = 0;
        this.onGround = true;
      }
    }
    if (this.invulnerable > 0) this.invulnerable--;
  }
  jump() {
    if (this.onGround) { this.vy = -this.jumpPower; this.onGround = false; return true; }
    return false;
  }
  draw(ctx, cameraX, frame) {
    const x = Math.round(this.x - cameraX), y = Math.round(this.y);
    if (this.invulnerable > 0 && Math.floor(this.invulnerable / 5) % 2 === 0) return;
    // Capa
    ctx.fillStyle = '#477a59'; ctx.fillRect(x + 5, y + 15, 8, 21);
    ctx.fillStyle = '#315b47'; ctx.fillRect(x + 4, y + 31, 10, 5);
    // Corpo e rosto
    ctx.fillStyle = '#d9a56f'; ctx.fillRect(x + 9, y + 13, 16, 18);
    ctx.fillStyle = '#f1c18a'; ctx.fillRect(x + 10, y + 15, 14, 13);
    // Cabelo
    ctx.fillStyle = '#493b35'; ctx.fillRect(x + 8, y + 9, 18, 8);
    ctx.fillRect(x + 7, y + 14, 5, 6);
    // Olho
    ctx.fillStyle = '#293b3b'; ctx.fillRect(this.facing === 1 ? x + 20 : x + 11, y + 19, 2, 3);
    // Túnica
    ctx.fillStyle = '#6d9b70'; ctx.fillRect(x + 8, y + 28, 17, 9);
    ctx.fillStyle = '#e9c16b'; ctx.fillRect(x + 15, y + 29, 3, 4);
    // Pernas animadas
    ctx.fillStyle = '#574c61';
    const step = Math.abs(this.vx) > 0 ? Math.floor(frame / 7) % 2 : 0;
    ctx.fillRect(x + 9, y + 36, 6, step ? 6 : 5);
    ctx.fillRect(x + 19, y + 36, 6, step ? 5 : 6);
    ctx.fillStyle = '#594538'; ctx.fillRect(x + 7, y + 40, 9, 3); ctx.fillRect(x + 18, y + 40, 9, 3);
  }
}
