// player.js — controla o personagem: movimento, pulo, colisão e desenho.
// O mesmo código serve para Nino e Nina; só mudam as cores e alguns detalhes visuais.
class Player {
  constructor(x, y, character = 'nino') {
    this.x = x;
    this.y = y;
    this.width = 32;
    this.height = 46;
    this.vx = 0;
    this.vy = 0;
    this.speed = 3.45;
    this.jumpPower = 11.4;
    this.onGround = false;
    this.facing = 1;
    this.invulnerable = 0;
    this.character = character;
    this.name = character.toUpperCase();
  }

  // Lê as teclas, aplica gravidade e verifica se pousou em uma plataforma.
  update(keys, platforms, worldWidth) {
    this.vx = 0;
    if (keys.left) { this.vx = -this.speed; this.facing = -1; }
    if (keys.right) { this.vx = this.speed; this.facing = 1; }
    this.x = Math.max(0, Math.min(worldWidth - this.width, this.x + this.vx));
    this.vy = Math.min(13, this.vy + 0.55);
    this.y += this.vy;
    this.onGround = false;

    for (const platform of platforms) {
      const overlaps = this.x + this.width > platform.x && this.x < platform.x + platform.width;
      const landed = this.y + this.height >= platform.y && this.y + this.height - this.vy <= platform.y + 8;
      if (overlaps && this.vy >= 0 && landed) {
        this.y = platform.y - this.height;
        this.vy = 0;
        this.onGround = true;
      }
    }
    if (this.invulnerable > 0) this.invulnerable--;
  }

  // Só permite pular quando o personagem está apoiado em uma plataforma.
  jump() {
    if (!this.onGround) return false;
    this.vy = -this.jumpPower;
    this.onGround = false;
    return true;
  }

  // Desenha Nino ou Nina com retângulos alinhados à grade para parecer pixel art.
  draw(ctx, cameraX, frame) {
    const x = Math.round(this.x - cameraX);
    const y = Math.round(this.y);
    if (this.invulnerable > 0 && Math.floor(this.invulnerable / 5) % 2 === 0) return;
    const walk = Math.abs(this.vx) > 0 ? Math.floor(frame / 6) % 2 : 0;
    const nina = this.character === 'nina';

    // Sombra no chão.
    ctx.fillStyle = '#25394a';
    ctx.fillRect(x + 4, y + 44, 26, 3);

    if (this.character === 'nino') {
      // NINO: capuz verde, cabelo castanho, cachecol vermelho e mochila dourada.
      ctx.fillStyle = '#315d70'; ctx.fillRect(x + 5, y + 18, 23, 23); ctx.fillRect(x + 2, y + 25, 8, 13);
      ctx.fillStyle = '#b77a43'; ctx.fillRect(x + 2, y + 24, 7, 13);
      ctx.fillStyle = '#e2b66c'; ctx.fillRect(x + 3, y + 26, 4, 7);
      ctx.fillStyle = '#477d62'; ctx.fillRect(x + 6, y + 5, 22, 17); ctx.fillRect(x + 10, y + 1, 14, 8); ctx.fillRect(x + 22, y + 8, 8, 9);
      ctx.fillStyle = '#79a978'; ctx.fillRect(x + 9, y + 5, 13, 4);
      ctx.fillStyle = '#f0c18e'; ctx.fillRect(x + 10, y + 13, 16, 15);
      ctx.fillStyle = '#594438'; ctx.fillRect(x + 9, y + 11, 8, 5); ctx.fillRect(x + 7, y + 15, 4, 7);
      ctx.fillStyle = '#c85f62'; ctx.fillRect(x + 9, y + 27, 18, 5); ctx.fillRect(this.facing === 1 ? x + 22 : x + 6, y + 30, 6, 8);
      ctx.fillStyle = '#e4c16f'; ctx.fillRect(x + 12, y + 33, 13, 7);
    } else if (nina) {
      // NINA: capuz lilás, cabelo rosa-avermelhado, túnica violeta e bolsinha azul.
      ctx.fillStyle = '#554a83'; ctx.fillRect(x + 5, y + 18, 23, 23); ctx.fillRect(x + 3, y + 25, 7, 13);
      ctx.fillStyle = '#6d8db2'; ctx.fillRect(x + 2, y + 25, 7, 12); ctx.fillStyle = '#a9c8e8'; ctx.fillRect(x + 4, y + 27, 3, 6);
      ctx.fillStyle = '#8055a4'; ctx.fillRect(x + 6, y + 5, 22, 17); ctx.fillRect(x + 10, y + 1, 14, 8); ctx.fillRect(x + 22, y + 8, 8, 9);
      ctx.fillStyle = '#b98bd1'; ctx.fillRect(x + 9, y + 5, 13, 4);
      ctx.fillStyle = '#f1c5a8'; ctx.fillRect(x + 10, y + 13, 16, 15);
      ctx.fillStyle = '#bd668d'; ctx.fillRect(x + 9, y + 10, 8, 7); ctx.fillRect(x + 7, y + 15, 4, 9); ctx.fillRect(x + 22, y + 12, 5, 8);
      ctx.fillStyle = '#8b6ac0'; ctx.fillRect(x + 9, y + 27, 18, 5); ctx.fillRect(this.facing === 1 ? x + 22 : x + 6, y + 30, 6, 8);
      ctx.fillStyle = '#e7b6d8'; ctx.fillRect(x + 12, y + 33, 13, 7);
      // Pequena presilha em forma de estrela.
      ctx.fillStyle = '#ffe28a'; ctx.fillRect(x + 8, y + 8, 4, 4); ctx.fillRect(x + 9, y + 7, 2, 6);
    } else if (this.character === 'luma') {
      // LUMA: personagem bônus com capuz azul-turquesa, cabelo dourado e capa azul.
      ctx.fillStyle = '#287c83'; ctx.fillRect(x + 5, y + 18, 23, 23); ctx.fillRect(x + 3, y + 25, 7, 13);
      ctx.fillStyle = '#4ab8b0'; ctx.fillRect(x + 6, y + 5, 22, 17); ctx.fillRect(x + 10, y + 1, 14, 8); ctx.fillRect(x + 22, y + 8, 8, 9);
      ctx.fillStyle = '#9ce8d8'; ctx.fillRect(x + 9, y + 5, 13, 4);
      ctx.fillStyle = '#f2c99e'; ctx.fillRect(x + 10, y + 13, 16, 15);
      ctx.fillStyle = '#e5b84f'; ctx.fillRect(x + 9, y + 10, 8, 7); ctx.fillRect(x + 7, y + 15, 4, 9); ctx.fillRect(x + 22, y + 12, 5, 8);
      ctx.fillStyle = '#2b8f99'; ctx.fillRect(x + 9, y + 27, 18, 5); ctx.fillRect(this.facing === 1 ? x + 22 : x + 6, y + 30, 6, 8);
      ctx.fillStyle = '#b4f0df'; ctx.fillRect(x + 12, y + 33, 13, 7);
      ctx.fillStyle = '#ffe58a'; ctx.fillRect(x + 20, y + 7, 5, 5); ctx.fillRect(x + 21, y + 5, 3, 9);
    } else if (this.character === 'ayla') {
      // AYLA: capuz rosa-escuro, túnica azul-violeta e detalhes de estrela.
      ctx.fillStyle = '#514b86'; ctx.fillRect(x + 5, y + 18, 23, 23); ctx.fillRect(x + 3, y + 25, 7, 13);
      ctx.fillStyle = '#a65b9c'; ctx.fillRect(x + 6, y + 5, 22, 17); ctx.fillRect(x + 10, y + 1, 14, 8); ctx.fillRect(x + 22, y + 8, 8, 9);
      ctx.fillStyle = '#e99acb'; ctx.fillRect(x + 9, y + 5, 13, 4);
      ctx.fillStyle = '#f1c5a8'; ctx.fillRect(x + 10, y + 13, 16, 15);
      ctx.fillStyle = '#6f5ca5'; ctx.fillRect(x + 9, y + 27, 18, 5); ctx.fillRect(this.facing === 1 ? x + 22 : x + 6, y + 30, 6, 8);
      ctx.fillStyle = '#d6b8ed'; ctx.fillRect(x + 12, y + 33, 13, 7);
      ctx.fillStyle = '#fff0a8'; ctx.fillRect(x + 20, y + 7, 5, 5); ctx.fillRect(x + 21, y + 5, 3, 9);
    } else {
      // THEO: capuz azul-marinho, traje dourado e ombreiras de explorador.
      ctx.fillStyle = '#31526f'; ctx.fillRect(x + 5, y + 18, 23, 23); ctx.fillRect(x + 3, y + 25, 7, 13);
      ctx.fillStyle = '#416f91'; ctx.fillRect(x + 6, y + 5, 22, 17); ctx.fillRect(x + 10, y + 1, 14, 8); ctx.fillRect(x + 22, y + 8, 8, 9);
      ctx.fillStyle = '#8fc4dc'; ctx.fillRect(x + 9, y + 5, 13, 4);
      ctx.fillStyle = '#edc49a'; ctx.fillRect(x + 10, y + 13, 16, 15);
      ctx.fillStyle = '#d4a13e'; ctx.fillRect(x + 7, y + 26, 7, 7); ctx.fillRect(x + 22, y + 26, 7, 7);
      ctx.fillRect(x + 9, y + 29, 18, 5); ctx.fillRect(this.facing === 1 ? x + 22 : x + 6, y + 32, 6, 7);
      ctx.fillStyle = '#ffe7a0'; ctx.fillRect(x + 12, y + 35, 13, 5);
    }

    // Detalhes compartilhados: olho, pernas, botas e amuleto mágico.
    ctx.fillStyle = '#293b48'; ctx.fillRect(this.facing === 1 ? x + 22 : x + 14, y + 18, 3, 4);
    ctx.fillStyle = '#e1bd82'; ctx.fillRect(x + 11, y + 40, 6, walk ? 5 : 4); ctx.fillRect(x + 21, y + 40, 6, walk ? 4 : 5);
    ctx.fillStyle = '#493d4b'; ctx.fillRect(x + 9, y + 43 + (walk ? 1 : 0), 9, 3); ctx.fillRect(x + 20, y + 43 + (walk ? 0 : 1), 9, 3);
    ctx.fillStyle = nina || this.character === 'luma' ? '#ffe28a' : '#9fe8e2'; ctx.fillRect(x + 18, y + 29, 4, 4);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(x + 19, y + 29, 2, 2);
  }
}
