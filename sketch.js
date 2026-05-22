// ============================================================
//  MINI PAC-MAN MAZE  –  p5.js Single-File Game  (v2 FIXED)
//  Paste into editor.p5js.org and press Play.
// ============================================================

// ── GAME STATES ──────────────────────────────────────────────
let gameState = 'menu';  // 'menu' | 'playing' | 'gameover' | 'win'

// ── CANVAS & GRID SETUP ──────────────────────────────────────
const CANVAS_W = 600;
const CANVAS_H = 620;
const COLS     = 21;
const ROWS     = 23;
const TILE     = 26;                            // px per tile
const OX       = (CANVAS_W - COLS * TILE) / 2; // horizontal offset
const OY       = 44;                            // vertical offset (score bar)

// ── COLOURS ──────────────────────────────────────────────────
const C_BG     = '#0a0a1e';
const C_WALL   = '#1a50dc';
const C_PATH   = '#06061a';
const C_PELLET = '#ffdc64';
const C_POWER  = '#ff64c8';
const C_PAC    = '#ffdc00';
const C_SCARED = '#1e3cb4';
const C_WHITE  = '#ffffff';
const C_ACCENT = '#ffdc00';

// Ghost colours: Blinky=red, Pinky=pink, Inky=cyan, Clyde=orange
const C_GHOSTS = ['#ff5050','#ffb4ff','#64dcff','#ffb450'];

// ── MAZE LAYOUT ───────────────────────────────────────────────
// 1=wall  0=path+pellet  2=power-pellet  9=ghost-house(no pellet)  8=ghost-door
// 21 columns × 23 rows — Pac-Man starts at row 17 col 10
//                        Ghost house rows 9-11, cols 8-12
const MAP = [
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],  // row 0
  [1,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,1],  // row 1
  [1,2,1,1,0,1,1,1,0,1,1,1,0,1,1,1,0,1,1,2,1],  // row 2
  [1,0,1,1,0,1,1,1,0,1,1,1,0,1,1,1,0,1,1,0,1],  // row 3
  [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],  // row 4
  [1,0,1,1,0,1,0,1,1,1,1,1,1,1,0,1,0,1,1,0,1],  // row 5
  [1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],  // row 6
  [1,1,1,1,0,1,1,1,0,1,1,1,0,1,1,1,0,1,1,1,1],  // row 7
  [1,1,1,1,0,1,0,0,0,0,8,0,0,0,0,1,0,1,1,1,1],  // row 8  (8=ghost door)
  [1,1,1,1,0,1,0,1,1,9,9,9,1,1,0,1,0,1,1,1,1],  // row 9  ghost house top
  [0,0,0,0,0,0,0,1,9,9,9,9,9,1,0,0,0,0,0,0,0],  // row 10 tunnel + house mid
  [1,1,1,1,0,1,0,1,9,9,9,9,9,1,0,1,0,1,1,1,1],  // row 11 ghost house bot
  [1,1,1,1,0,1,0,0,0,0,0,0,0,0,0,1,0,1,1,1,1],  // row 12
  [1,1,1,1,0,1,0,1,1,1,1,1,1,1,0,1,0,1,1,1,1],  // row 13
  [1,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,1],  // row 14
  [1,0,1,1,0,1,1,1,0,1,1,1,0,1,1,1,0,1,1,0,1],  // row 15
  [1,2,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0,2,1],  // row 16
  [1,1,0,1,0,1,0,1,1,1,1,1,1,1,0,1,0,1,0,1,1],  // row 17
  [1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],  // row 18
  [1,0,1,1,1,1,1,1,0,1,1,1,0,1,1,1,1,1,1,0,1],  // row 19
  [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],  // row 20
  [1,0,1,1,1,1,0,1,1,1,1,1,1,1,0,1,1,1,1,0,1],  // row 21
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],  // row 22
];

// ── RUNTIME GRIDS ────────────────────────────────────────────
let maze    = [];   // live copy of MAP (walls unchanged)
let pellets = [];   // 0=none 1=normal 2=power

// ── PAC-MAN OBJECT ───────────────────────────────────────────
// Tile-based movement: move col/row, interpolate pixel x/y
let pm = {
  col: 10, row: 20,   // starting tile (open path)
  x: 0, y: 0,         // pixel position (computed from col/row)
  dx: 0, dy: 0,       // current dir (+1/-1)
  ndx: 0, ndy: 0,     // buffered next dir
  moving: false,       // are we mid-step?
  stepX: 0, stepY: 0, // pixel steps toward next tile
  speed: 3,            // px per frame
  t: 0,                // interpolation progress 0..TILE
  mouth: 0.15,         // mouth angle
  mDir: 1,             // mouth anim dir
  r: 10,               // draw radius
};

// ── GHOSTS ───────────────────────────────────────────────────
let ghosts = [];

// Each ghost: starting tile inside the house, release delay (frames)
const GHOST_DEFS = [
  { col:10, row:9,  delay:  60, color:0 },  // Blinky
  { col: 9, row:10, delay: 150, color:1 },  // Pinky
  { col:10, row:10, delay: 240, color:2 },  // Inky
  { col:11, row:10, delay: 330, color:3 },  // Clyde
];

// Ghost house exit path (tiles to walk to reach the maze)
// Each ghost moves up to row 8 col 10 (the door), then proceeds left to col 10 row 6
const EXIT_PATH = [
  {col:10,row:9},{col:10,row:8},{col:10,row:7},{col:10,row:6}
];

// ── SCORE ─────────────────────────────────────────────────────
let score        = 0;
let highScore    = 0;
let totalPellets = 0;
let frighTimer   = 0;
const FRIGHT_DUR = 300;  // 5 s @ 60 fps

// ── MISC ──────────────────────────────────────────────────────
let flash  = 0;     // frame counter for blinking text
let stars  = [];    // decorative stars on menu/overlay

// =============================================================
//  p5.js LIFECYCLE
// =============================================================

function setup() {
  createCanvas(CANVAS_W, CANVAS_H);
  frameRate(60);
  textFont('monospace');
  buildStars(70);
  initGame();
}

function draw() {
  background(C_BG);
  drawStars();

  if      (gameState === 'menu')     drawMenu();
  else if (gameState === 'playing')  drawGame();
  else if (gameState === 'gameover') drawGameOver();
  else if (gameState === 'win')      drawWin();

  flash++;
}

// =============================================================
//  INIT
// =============================================================

/** Reset everything for a fresh game. */
function initGame() {
  score        = 0;
  frighTimer   = 0;
  totalPellets = 0;
  maze         = [];
  pellets      = [];

  // Deep-copy MAP → maze and populate pellet grid
  for (let r = 0; r < ROWS; r++) {
    maze.push([...MAP[r]]);
    pellets.push(new Array(COLS).fill(0));
    for (let c = 0; c < COLS; c++) {
      if (MAP[r][c] === 0) { pellets[r][c] = 1; totalPellets++; }
      if (MAP[r][c] === 2) { pellets[r][c] = 2; totalPellets++; }
    }
  }

  // ── Pac-Man reset ──
  pm.col = 10; pm.row = 20;
  pm.x   = tileX(pm.col);
  pm.y   = tileY(pm.row);
  pm.dx  = 0; pm.dy = 0;
  pm.ndx = 0; pm.ndy = 0;
  pm.moving = false;
  pm.t = 0;

  // ── Ghosts reset ──
  ghosts = [];
  for (let i = 0; i < GHOST_DEFS.length; i++) {
    let d = GHOST_DEFS[i];
    ghosts.push({
      col: d.col, row: d.row,
      x:   tileX(d.col),
      y:   tileY(d.row),
      dx: 0, dy: -1,        // initially trying to move up
      speed: 2,
      colorIdx: d.color,
      delay:    d.delay,    // frames before this ghost starts moving
      exiting:  true,       // still leaving ghost house
      exitStep: 0,          // index in EXIT_PATH
      frightened: false,
      moving: false,
      t: 0,
      targetCol: 0, targetRow: 0,
    });
  }
}

// =============================================================
//  COORDINATE HELPERS
// =============================================================

/** Centre-x of tile column c */
function tileX(c) { return OX + c * TILE + TILE / 2; }

/** Centre-y of tile row r */
function tileY(r) { return OY + r * TILE + TILE / 2; }

/** Is tile (c,r) a solid wall (for Pac-Man)? */
function isWall(c, r) {
  if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return true;
  return MAP[r][c] === 1;
}

/** Is tile (c,r) a wall or ghost-house (for Pac-Man; ghosts ignore house)? */
function isBlocked(c, r) {
  if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return true;
  return MAP[r][c] === 1 || MAP[r][c] === 9 || MAP[r][c] === 8;
}

/** Is tile (c,r) blocked for a ghost that has already exited? */
function isGhostWall(c, r) {
  if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return true;
  return MAP[r][c] === 1;
}

// =============================================================
//  STARS
// =============================================================

function buildStars(n) {
  stars = [];
  for (let i = 0; i < n; i++)
    stars.push({ x: random(CANVAS_W), y: random(CANVAS_H),
                 s: random(1, 2.5), b: random(80, 180) });
}

function drawStars() {
  noStroke();
  for (let s of stars) {
    let tw = s.b + 55 * sin(frameCount * 0.025 + s.x);
    fill(tw, tw, tw, 140);
    ellipse(s.x, s.y, s.s);
  }
}

// =============================================================
//  MENU
// =============================================================

function drawMenu() {
  glowText('MINI PAC-MAN MAZE', CANVAS_W / 2, 105, 34, C_ACCENT);

  // Animated Pac-Man icon
  push();
  translate(CANVAS_W / 2, 168);
  let a = 0.2 + 0.2 * abs(sin(frameCount * 0.07));
  fill(C_PAC); noStroke();
  arc(0, 0, 58, 58, a, TWO_PI - a, PIE);
  pop();

  fill('#b4c8ff');
  textSize(13); textAlign(CENTER, CENTER);
  text('Collect ALL pellets · Dodge the ghosts', CANVAS_W/2, 218);
  text('Arrow Keys or WASD to move', CANVAS_W/2, 238);
  text('Pink pellets = Ghosts turn blue = Eat them!', CANVAS_W/2, 258);

  if (highScore > 0) {
    fill(C_ACCENT); textSize(15);
    text('HIGH SCORE: ' + highScore, CANVAS_W/2, 290);
  }

  drawBtn('START GAME', CANVAS_W/2, 348, 210, 48, C_ACCENT, '#111');

  // Ghost colour key
  let gnames = ['BLINKY','PINKY','INKY','CLYDE'];
  for (let i = 0; i < 4; i++) {
    let bx = 82 + i * 112;
    fill(C_GHOSTS[i]); noStroke();
    ghostShape(bx, 435, 13);
    fill(C_WHITE); textSize(9);
    text(gnames[i], bx, 458);
  }

  fill('#9090cc'); textSize(11);
  text('· Normal pellet = 10 pts  ·  Power pellet = 50 pts  ·  Ghost = 200 pts ·', CANVAS_W/2, 490);

  if (floor(flash / 28) % 2 === 0) {
    fill(200, 200, 255, 200); textSize(12);
    text('Click  START GAME  to play', CANVAS_W/2, 535);
  }

  fill('#505080'); textSize(10);
  text('Mini Pac-Man Maze  ·  p5.js Edition', CANVAS_W/2, 570);
}

// =============================================================
//  GAMEPLAY
// =============================================================

function drawGame() {
  updatePM();
  updateGhosts();
  collectPellet();
  checkGhosts();
  if (frighTimer > 0) frighTimer--;

  drawHUD();
  drawMaze();
  drawPellets();
  drawGhosts();
  drawPM();
}

// ── HUD (score bar) ──────────────────────────────────────────
function drawHUD() {
  fill(0, 0, 0, 180); noStroke();
  rect(0, 0, CANVAS_W, OY);

  fill(C_ACCENT); textSize(14); textAlign(LEFT, CENTER);
  text('SCORE: ' + score, 12, OY / 2);

  fill('#a0a0ff'); textAlign(RIGHT, CENTER);
  text('BEST: ' + max(score, highScore), CANVAS_W - 12, OY / 2);

  // Progress bar
  let eaten = totalPellets - remainingPellets();
  let pct   = totalPellets > 0 ? eaten / totalPellets : 0;
  let bw = 170, bx = CANVAS_W/2 - bw/2, by = OY/2 - 7;
  stroke('#505090'); strokeWeight(1); noFill();
  rect(bx, by, bw, 14, 7);
  noStroke(); fill(C_ACCENT);
  rect(bx+1, by+1, (bw-2)*pct, 12, 6);
  fill('#111'); textSize(9); textAlign(CENTER, CENTER);
  text(eaten + '/' + totalPellets + ' pellets', CANVAS_W/2, by + 7);
}

// ── Maze tiles ───────────────────────────────────────────────
function drawMaze() {
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      let x = OX + c * TILE, y = OY + r * TILE;
      let t = MAP[r][c];
      if (t === 1) {
        // Wall block
        fill(C_WALL); noStroke();
        rect(x, y, TILE, TILE);
        // Inner border highlight
        stroke(80, 140, 255, 70); strokeWeight(1); noFill();
        rect(x+1, y+1, TILE-2, TILE-2, 2);
        noStroke();
      } else if (t === 9) {
        // Ghost house interior
        fill('#0d0d3a'); noStroke();
        rect(x, y, TILE, TILE);
      } else {
        // Open path
        fill(C_PATH); noStroke();
        rect(x, y, TILE, TILE);
      }
    }
  }
  // Ghost house door (pink horizontal bar at row 8)
  let doorY = OY + 8 * TILE;
  let doorX1 = OX + 9 * TILE, doorX2 = OX + 12 * TILE;
  stroke('#ff96c8'); strokeWeight(3);
  line(doorX1, doorY + TILE, doorX2, doorY + TILE);
  noStroke();
}

// ── Pellets ───────────────────────────────────────────────────
function drawPellets() {
  noStroke();
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (pellets[r][c] === 1) {
        fill(C_PELLET);
        ellipse(tileX(c), tileY(r), 5, 5);
      } else if (pellets[r][c] === 2) {
        let p = 7 + 3 * sin(frameCount * 0.12);
        fill(C_POWER);
        ellipse(tileX(c), tileY(r), p, p);
      }
    }
  }
}

// =============================================================
//  PAC-MAN MOVEMENT  (tile-to-tile stepping)
// =============================================================

function updatePM() {
  // Mouth animation
  pm.mouth += 0.07 * pm.mDir;
  if (pm.mouth > 0.38) pm.mDir = -1;
  if (pm.mouth < 0.03) pm.mDir =  1;

  if (!pm.moving) {
    // Try buffered direction first
    let nd = tryDir(pm.ndx, pm.ndy);
    if (nd) { pm.dx = pm.ndx; pm.dy = pm.ndy; }

    // Try current direction
    let cd = tryDir(pm.dx, pm.dy);
    if (cd) {
      pm.moving   = true;
      pm.t        = 0;
      pm.targetCol = pm.col + pm.dx;
      pm.targetRow = pm.row + pm.dy;
      // Tunnel wrap column
      if (pm.targetCol < 0)    pm.targetCol = COLS - 1;
      if (pm.targetCol >= COLS) pm.targetCol = 0;
    }
  }

  if (pm.moving) {
    pm.t += pm.speed;
    // Smooth pixel position
    pm.x = lerp(tileX(pm.col), tileX(pm.targetCol), pm.t / TILE);
    pm.y = lerp(tileY(pm.row), tileY(pm.targetRow), pm.t / TILE);

    if (pm.t >= TILE) {
      // Arrived at next tile
      pm.col = pm.targetCol;
      pm.row = pm.targetRow;
      pm.x   = tileX(pm.col);
      pm.y   = tileY(pm.row);
      pm.moving = false;
      pm.t = 0;
    }
  }
}

/** Returns true if moving (dx,dy) from current tile is valid. */
function tryDir(dx, dy) {
  if (dx === 0 && dy === 0) return false;
  let nc = pm.col + dx;
  let nr = pm.row + dy;
  if (nc < 0) nc = COLS - 1;
  if (nc >= COLS) nc = 0;
  return !isBlocked(nc, nr);
}

function drawPM() {
  let a   = pm.mouth;
  let rot = atan2(pm.dy, pm.dx);
  push();
  translate(pm.x, pm.y);
  rotate(rot);
  fill(C_PAC); noStroke();
  arc(0, 0, pm.r * 2, pm.r * 2, a, TWO_PI - a, PIE);
  pop();
}

// =============================================================
//  GHOST MOVEMENT
// =============================================================

function updateGhosts() {
  for (let g of ghosts) {
    // Countdown delay before ghost starts
    if (g.delay > 0) { g.delay--; continue; }

    g.frightened = (frighTimer > 0);

    if (g.exiting) {
      // Walk through preset exit path tile by tile
      exitStep(g);
    } else {
      // Normal tile-to-tile movement in the maze
      moveGhost(g);
    }
  }
}

/** Guide ghost along EXIT_PATH until it's fully out. */
function exitStep(g) {
  if (!g.moving) {
    if (g.exitStep < EXIT_PATH.length) {
      let target = EXIT_PATH[g.exitStep];
      g.targetCol = target.col;
      g.targetRow = target.row;
      g.moving    = true;
      g.t         = 0;
      g.exitStep++;
    } else {
      // Exited! Pick first real direction
      g.exiting = false;
      g.moving  = false;
      pickGhostDir(g);
    }
  }
  if (g.moving) {
    g.t += g.speed;
    g.x = lerp(tileX(g.col), tileX(g.targetCol), g.t / TILE);
    g.y = lerp(tileY(g.row), tileY(g.targetRow), g.t / TILE);
    if (g.t >= TILE) {
      g.col = g.targetCol; g.row = g.targetRow;
      g.x   = tileX(g.col); g.y = tileY(g.row);
      g.moving = false; g.t = 0;
    }
  }
}

/** Standard ghost movement: pick direction at each tile, interpolate. */
function moveGhost(g) {
  if (!g.moving) {
    pickGhostDir(g);
    let nc = g.col + g.dx;
    let nr = g.row + g.dy;
    // Tunnel wrap
    if (nc < 0) nc = COLS - 1;
    if (nc >= COLS) nc = 0;
    if (isGhostWall(nc, nr)) {
      // Stuck — try any direction
      pickGhostDirAny(g);
      nc = g.col + g.dx;
      nr = g.row + g.dy;
    }
    g.targetCol = nc;
    g.targetRow = nr;
    g.moving    = true;
    g.t         = 0;
  }

  g.t += g.speed;
  g.x = lerp(tileX(g.col), tileX(g.targetCol), g.t / TILE);
  g.y = lerp(tileY(g.row), tileY(g.targetRow), g.t / TILE);

  if (g.t >= TILE) {
    g.col = g.targetCol; g.row = g.targetRow;
    g.x   = tileX(g.col); g.y = tileY(g.row);
    g.moving = false; g.t = 0;
  }
}

/** Choose a valid direction, preferring to chase (or flee if frightened). */
function pickGhostDir(g) {
  const DIRS = [{dx:1,dy:0},{dx:-1,dy:0},{dx:0,dy:1},{dx:0,dy:-1}];

  // Exclude reverse direction
  let candidates = DIRS.filter(d => !(d.dx === -g.dx && d.dy === -g.dy));

  // Exclude wall tiles
  let valid = candidates.filter(d => {
    let nc = g.col + d.dx, nr = g.row + d.dy;
    if (nc < 0) nc = COLS-1; if (nc >= COLS) nc = 0;
    return !isGhostWall(nc, nr);
  });

  if (valid.length === 0) return; // dead end — keep direction

  let chosen;
  if (g.frightened) {
    // Flee: random direction
    chosen = random(valid);
  } else {
    // Chase Pac-Man: sort by distance to Pac-Man's tile
    valid.sort((a, b) => {
      let dA = dist(g.col + a.dx, g.row + a.dy, pm.col, pm.row);
      let dB = dist(g.col + b.dx, g.row + b.dy, pm.col, pm.row);
      return dA - dB;
    });
    // 75% chase, 25% random (keeps gameplay interesting)
    chosen = (random() < 0.75) ? valid[0] : random(valid);
  }
  g.dx = chosen.dx; g.dy = chosen.dy;
}

/** Fallback: pick any valid direction (allows reversing). */
function pickGhostDirAny(g) {
  const DIRS = [{dx:1,dy:0},{dx:-1,dy:0},{dx:0,dy:1},{dx:0,dy:-1}];
  let valid = DIRS.filter(d => {
    let nc = g.col + d.dx, nr = g.row + d.dy;
    if (nc < 0) nc = COLS-1; if (nc >= COLS) nc = 0;
    return !isGhostWall(nc, nr);
  });
  if (valid.length > 0) {
    let d = random(valid);
    g.dx = d.dx; g.dy = d.dy;
  }
}

function drawGhosts() {
  for (let g of ghosts) {
    if (g.delay > 0) continue;  // not released yet

    // Colour: frightened turns blue; blinks white in last 1.5 s
    let col;
    if (g.frightened) {
      let blink = frighTimer < 90 && floor(flash / 8) % 2 === 0;
      col = blink ? C_WHITE : C_SCARED;
    } else {
      col = C_GHOSTS[g.colorIdx];
    }

    fill(col); noStroke();
    ghostShape(g.x, g.y, 11);

    // Eyes
    if (!g.frightened) {
      fill(255); ellipse(g.x-4, g.y-4, 6, 7); ellipse(g.x+4, g.y-4, 6, 7);
      fill('#0000cc');
      ellipse(g.x-4+g.dx*2, g.y-4+g.dy*2, 3, 3);
      ellipse(g.x+4+g.dx*2, g.y-4+g.dy*2, 3, 3);
    } else {
      // Scared dots
      fill(255, 180, 180);
      ellipse(g.x-3, g.y-3, 4, 4); ellipse(g.x+3, g.y-3, 4, 4);
      // Scared mouth squiggle
      stroke(255,180,180); strokeWeight(1.5); noFill();
      beginShape();
      for (let sx = -4; sx <= 4; sx += 2)
        vertex(g.x + sx, g.y + 3 + (sx%4===0?2:-1));
      endShape(); noStroke();
    }
  }
}

/** Ghost body: dome top + wavy skirt, centred at (cx,cy), radius r. */
function ghostShape(cx, cy, r) {
  beginShape();
  for (let a = PI; a <= TWO_PI + 0.01; a += 0.18)
    vertex(cx + cos(a)*r, cy + sin(a)*r);
  // Wavy bottom skirt (4 bumps)
  let bumps = 4;
  for (let i = 0; i <= bumps; i++) {
    let bx = (cx + r) - i * (2*r/bumps);
    let by = cy + r * (i%2===0 ? 0.5 : -0.05);
    vertex(bx, by);
  }
  endShape(CLOSE);
}

// =============================================================
//  COLLISION DETECTION
// =============================================================

/** Pac-Man eats a pellet when it arrives at a tile. */
function collectPellet() {
  if (pm.moving) return;   // only collect when standing on tile
  let c = pm.col, r = pm.row;
  if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return;

  if (pellets[r][c] === 1) {
    pellets[r][c] = 0;
    score += 10;
  } else if (pellets[r][c] === 2) {
    pellets[r][c] = 0;
    score += 50;
    frighTimer = FRIGHT_DUR;   // activate frightened mode
  }

  // Win check
  if (remainingPellets() === 0) {
    highScore = max(score, highScore);
    gameState = 'win';
  }
}

/** Count pellets left on board. */
function remainingPellets() {
  let n = 0;
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++)
      if (pellets[r][c] > 0) n++;
  return n;
}

/** Check if Pac-Man tile overlaps any ghost's tile. */
function checkGhosts() {
  for (let g of ghosts) {
    if (g.delay > 0) continue;
    // Use pixel distance for smooth feel
    if (dist(pm.x, pm.y, g.x, g.y) < 18) {
      if (g.frightened) {
        // Eat ghost
        score += 200;
        // Send ghost back to house
        g.col = GHOST_DEFS[g.colorIdx].col;
        g.row = GHOST_DEFS[g.colorIdx].row;
        g.x   = tileX(g.col); g.y = tileY(g.row);
        g.exiting = true; g.exitStep = 0;
        g.moving  = false; g.t = 0;
        g.frightened = false;
        g.delay = 60;
      } else {
        highScore = max(score, highScore);
        gameState = 'gameover';
      }
    }
  }
}

// =============================================================
//  GAME OVER SCREEN
// =============================================================

function drawGameOver() {
  fill(8, 8, 25, 215); rect(0, 0, CANVAS_W, CANVAS_H);

  glowText('GAME OVER', CANVAS_W/2, 185, 50, '#ff4040');

  fill(C_WHITE); textSize(21); textAlign(CENTER, CENTER);
  text('SCORE:  ' + score, CANVAS_W/2, 262);

  if (score > 0 && score >= highScore) {
    fill(C_ACCENT); textSize(16);
    text('✦  NEW HIGH SCORE!  ✦', CANVAS_W/2, 298);
  } else if (highScore > 0) {
    fill('#9090ff'); textSize(15);
    text('BEST: ' + highScore, CANVAS_W/2, 298);
  }

  drawBtn('RESTART',      CANVAS_W/2, 375, 190, 46, '#ff5050', '#1a0000');
  drawBtn('BACK TO MENU', CANVAS_W/2, 435, 190, 46, '#6478ff', '#00001a');

  fill('#8888aa'); textSize(12);
  text('A ghost caught you!  Better luck next time.', CANVAS_W/2, 505);
}

// =============================================================
//  WIN SCREEN
// =============================================================

function drawWin() {
  fill(8, 8, 25, 215); rect(0, 0, CANVAS_W, CANVAS_H);

  // Confetti
  randomSeed(7);
  for (let i = 0; i < 80; i++) {
    fill(random(255), random(255), random(100,255), 160);
    noStroke();
    ellipse(random(CANVAS_W), random(CANVAS_H), random(4,11));
  }

  glowText('YOU WIN!', CANVAS_W/2, 180, 54, C_ACCENT);

  fill(C_WHITE); textSize(18); textAlign(CENTER, CENTER);
  text('All pellets collected!', CANVAS_W/2, 252);
  text('FINAL SCORE:  ' + score, CANVAS_W/2, 285);

  if (score >= highScore) {
    fill(C_ACCENT); textSize(16);
    text('✦  NEW HIGH SCORE!  ✦', CANVAS_W/2, 318);
  }

  drawBtn('PLAY AGAIN',   CANVAS_W/2, 390, 190, 46, C_ACCENT, '#1a1a00');
  drawBtn('BACK TO MENU', CANVAS_W/2, 450, 190, 46, '#6478ff', '#00001a');

  fill('#78c878'); textSize(13);
  text('Pac-Man is victorious! 🎉', CANVAS_W/2, 520);
}

// =============================================================
//  UI HELPERS
// =============================================================

/** Retro arcade button. */
function drawBtn(label, cx, cy, w, h, bg, fg) {
  let hov = mouseX > cx-w/2 && mouseX < cx+w/2 &&
            mouseY > cy-h/2 && mouseY < cy+h/2;
  // Shadow
  fill(0,0,0,90); noStroke();
  rect(cx-w/2+4, cy-h/2+4, w, h, 9);
  // Body
  fill(hov ? lerpColor(color(bg), color(255,255,255), 0.18) : color(bg));
  stroke(255,255,255,50); strokeWeight(1.5);
  rect(cx-w/2, cy-h/2, w, h, 9);
  noStroke();
  // Label
  fill(fg || '#000000');
  textSize(15); textAlign(CENTER, CENTER); textStyle(BOLD);
  text(label, cx, cy);
  textStyle(NORMAL);
}

/** Text with glow halo underneath. */
function glowText(txt, cx, cy, sz, col) {
  textAlign(CENTER, CENTER); textSize(sz); textStyle(BOLD);
  let c = color(col);
  for (let i = 5; i >= 1; i--) {
    let a = color(red(c), green(c), blue(c), 35/i);
    fill(a);
    text(txt, cx, cy + i*2);
    text(txt, cx - i, cy);
    text(txt, cx + i, cy);
  }
  fill(col); text(txt, cx, cy);
  textStyle(NORMAL);
}

/** True if mouse is inside a centred rectangle. */
function isOver(cx, cy, w, h) {
  return mouseX > cx-w/2 && mouseX < cx+w/2 &&
         mouseY > cy-h/2 && mouseY < cy+h/2;
}

// =============================================================
//  INPUT
// =============================================================

/** Buffer Pac-Man's next direction. */
function keyPressed() {
  if (gameState !== 'playing') return;
  if (keyCode === LEFT_ARROW  || key === 'a' || key === 'A') { pm.ndx=-1; pm.ndy= 0; }
  if (keyCode === RIGHT_ARROW || key === 'd' || key === 'D') { pm.ndx= 1; pm.ndy= 0; }
  if (keyCode === UP_ARROW    || key === 'w' || key === 'W') { pm.ndx= 0; pm.ndy=-1; }
  if (keyCode === DOWN_ARROW  || key === 's' || key === 'S') { pm.ndx= 0; pm.ndy= 1; }
  return false;  // prevent page scroll
}

/** Handle button clicks for all screens. */
function mousePressed() {
  if (gameState === 'menu') {
    if (isOver(CANVAS_W/2, 348, 210, 48)) { initGame(); gameState = 'playing'; }
  }
  if (gameState === 'gameover') {
    if (isOver(CANVAS_W/2, 375, 190, 46)) { initGame(); gameState = 'playing'; }
    if (isOver(CANVAS_W/2, 435, 190, 46)) { gameState = 'menu'; }
  }
  if (gameState === 'win') {
    if (isOver(CANVAS_W/2, 390, 190, 46)) { initGame(); gameState = 'playing'; }
    if (isOver(CANVAS_W/2, 450, 190, 46)) { gameState = 'menu'; }
  }
}

/** Block arrow-key page scrolling. */
function keyDown() { return false; }
