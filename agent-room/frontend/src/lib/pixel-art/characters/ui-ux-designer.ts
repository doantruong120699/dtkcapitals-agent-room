/**
 * UI/UX Designer character pixel art data.
 *
 * Design: Creative female chibi character on a 24x32 grid.
 * She holds a stylus/pen and has a beret — artistic look.
 *
 * Palette:
 *   0: #F5D0B5 skin light
 *   1: #E8A87C skin shadow
 *   2: #A855F7 purple top (main color)
 *   3: #7E22CE dark purple trim
 *   4: #1A1A2E navy (hair dark)
 *   5: #FFFFFF white
 *   6: #4B2840 dark plum hair
 *   7: #F59E0B gold / pen tip
 *   8: #EF4444 red (error)
 *   9: #000000 black
 */

import type { CharacterData } from '../types';

function emptyGrid(): (number | null)[][] {
  return Array.from({ length: 32 }, () => Array<number | null>(24).fill(null));
}

function cloneGrid(g: (number | null)[][]): (number | null)[][] {
  return g.map((row) => [...row]);
}

/**
 * Base frame: creative designer with beret, holding a stylus pen
 */
function buildBaseFrame(): (number | null)[][] {
  const g = emptyGrid();

  // --- BERET (rows 0-2) ---
  // row 0: beret top
  for (let c = 8; c <= 15; c++) g[0][c] = 3;
  // row 1: beret wider
  for (let c = 7; c <= 16; c++) g[1][c] = 2;
  g[1][7] = 3; g[1][16] = 3;
  // row 2: beret brim
  for (let c = 6; c <= 17; c++) g[2][c] = 3;

  // --- HEAD (rows 3-8, centred at cols 8-15) ---
  // rows 3-8: face (skin) with hair sides
  for (let r = 3; r <= 8; r++) {
    g[r][7] = 6; // left hair
    for (let c = 8; c <= 15; c++) g[r][c] = 0; // skin
    g[r][16] = 6; // right hair
  }

  // Short stylish hair (asymmetric bangs)
  g[3][8] = 6; g[3][9] = 6; g[3][10] = 6; // bangs left
  g[3][14] = 6; g[3][15] = 6; // bangs right

  // row 4: eyes (larger, creative eyes)
  g[4][9]  = 4; g[4][10] = 9;
  g[4][13] = 4; g[4][14] = 9;
  // eye sparkle
  g[4][9] = 5;

  // row 3: eyebrows
  g[3][9]  = 6; g[3][10] = 6;
  g[3][13] = 6; g[3][14] = 6;

  // row 6: cheek blush
  g[6][8]  = 1;
  g[6][15] = 1;

  // row 7: small smile
  g[7][10] = 1; g[7][11] = 1; g[7][12] = 1; g[7][13] = 1;

  // rows 9-10: neck
  for (let r = 9; r <= 10; r++) {
    for (let c = 10; c <= 13; c++) g[r][c] = 0;
  }
  // row 11: collar
  for (let c = 9; c <= 14; c++) g[11][c] = 0;

  // --- SHORT HAIR (rows 9-12, sides) ---
  for (let r = 9; r <= 11; r++) {
    g[r][6] = 6;
    g[r][7] = 6;
    g[r][16] = 6;
    g[r][17] = 6;
  }

  // Small earring (gold)
  g[8][7]  = 7;
  g[8][16] = 7;

  // --- BODY (rows 12-24) ---
  // rows 12-20: torso — purple top
  for (let r = 12; r <= 20; r++) {
    g[r][7]  = 3; // left outline
    g[r][16] = 3; // right outline
    for (let c = 8; c <= 15; c++) g[r][c] = 2; // purple top
  }

  // rows 12-14: white collar / neckline
  for (let c = 10; c <= 13; c++) g[12][c] = 5;
  g[13][11] = 5; g[13][12] = 5;

  // Small design motif on shirt (color wheel hint)
  g[16][10] = 7; g[16][11] = 3; g[16][12] = 5;
  g[17][10] = 3; g[17][11] = 7; g[17][12] = 3;

  // rows 21-24: pants (dark)
  for (let r = 21; r <= 24; r++) {
    g[r][7]  = 4;
    g[r][16] = 4;
    for (let c = 8; c <= 15; c++) g[r][c] = 4;
  }

  // --- STYLUS PEN (right hand, cols 17-22) ---
  // Right arm extended holding pen
  for (let r = 14; r <= 19; r++) {
    g[r][16] = 2;
    g[r][17] = 0; // skin (hand area)
  }
  g[18][17] = 0; g[19][17] = 0; g[20][17] = 0;
  // Pen shaft
  for (let r = 14; r <= 20; r++) {
    g[r][18] = 9;
  }
  // Pen tip (gold)
  g[20][18] = 7;
  g[21][18] = 7;

  // --- LEFT ARM (rows 14-20, cols 5-7) ---
  for (let r = 14; r <= 19; r++) {
    g[r][6] = 2;
    g[r][7] = 2;
  }
  // Left hand / skin
  g[19][5] = 0;
  g[20][5] = 0;
  g[20][6] = 0;

  // --- COLOR PALETTE (left hand, rows 19-23, cols 1-5) ---
  // Palette board
  for (let r = 19; r <= 23; r++) {
    for (let c = 2; c <= 5; c++) g[r][c] = 9;
  }
  // Color dots on palette
  g[20][3] = 8; // red
  g[20][4] = 2; // purple
  g[21][3] = 7; // gold/yellow
  g[21][4] = 4; // navy/blue
  g[22][3] = 5; // white
  g[22][4] = 3; // dark purple

  // --- LEGS (rows 25-31) ---
  // left leg
  for (let r = 25; r <= 30; r++) {
    g[r][8]  = 4;
    g[r][9]  = 4;
    g[r][10] = 4;
  }
  // right leg
  for (let r = 25; r <= 30; r++) {
    g[r][13] = 4;
    g[r][14] = 4;
    g[r][15] = 4;
  }
  // feet / shoes (dark)
  g[31][7]  = 9; g[31][8]  = 9; g[31][9]  = 9; g[31][10] = 9;
  g[31][13] = 9; g[31][14] = 9; g[31][15] = 9; g[31][16] = 9;

  return g;
}

// Idle animation (2 frames) — blink
function buildIdleFrames(): (number | null)[][][] {
  const f0 = buildBaseFrame();
  const f1 = cloneGrid(f0);
  // Blink
  f1[4][9]  = 6; f1[4][10] = 6;
  f1[4][13] = 6; f1[4][14] = 6;
  return [f0, f1];
}

// Working animation (3 frames) — drawing with pen
function buildWorkingFrames(): (number | null)[][][] {
  const base = buildBaseFrame();

  const f0 = cloneGrid(base);
  f0[20][18] = 7; // pen tip position 1

  const f1 = cloneGrid(base);
  // Pen moves down
  f1[21][18] = 7;
  f1[22][18] = 7;
  f1[20][18] = 9;

  const f2 = cloneGrid(base);
  // Pen back up
  f2[19][18] = 7;
  f2[20][18] = 9;

  return [f0, f1, f2];
}

// Walk frames
function buildWalkFrames(penUp: boolean): (number | null)[][][] {
  const frames: (number | null)[][][] = [];

  for (let step = 0; step < 4; step++) {
    const g = cloneGrid(buildBaseFrame());

    const leftShift  = (step === 0 || step === 1) ? 1 : -1;
    const rightShift = (step === 2 || step === 3) ? 1 : -1;

    // Clear legs
    for (let r = 25; r <= 31; r++) {
      for (let c = 5; c <= 17; c++) g[r][c] = null;
    }

    // Redraw left leg
    const lBase = 25 + leftShift;
    for (let r = lBase; r <= 30; r++) {
      g[r][8] = 4; g[r][9] = 4; g[r][10] = 4;
    }
    g[31][7]  = 9; g[31][8]  = 9; g[31][9]  = 9; g[31][10] = 9;

    // Redraw right leg
    const rBase = 25 + rightShift;
    for (let r = rBase; r <= 30; r++) {
      g[r][13] = 4; g[r][14] = 4; g[r][15] = 4;
    }
    g[31][13] = 9; g[31][14] = 9; g[31][15] = 9; g[31][16] = 9;

    // Pen held up when delivering
    if (penUp && step % 2 === 0) {
      for (let r = 14; r <= 21; r++) g[r][18] = null;
      for (let r = 10; r <= 17; r++) g[r][18] = 9;
      g[10][18] = 7; // tip up
    }

    // Body bob
    if (step % 2 !== 0) {
      for (let r = 0; r <= 27; r++) {
        const target = r - 1;
        if (target >= 0 && target < 32) {
          g[target] = [...g[r]];
          g[r] = Array<number | null>(24).fill(null);
        }
      }
    }

    frames.push(g);
  }

  return frames;
}

// Waiting animation (2 frames) — foot tap
function buildWaitingFrames(): (number | null)[][][] {
  const f0 = buildBaseFrame();
  const f1 = cloneGrid(f0);
  for (let c = 13; c <= 16; c++) f1[31][c] = null;
  f1[31][14] = 9; f1[31][15] = 9; f1[31][16] = 9; f1[31][17] = 9;
  return [f0, f1];
}

// Error animation (2 frames) — red tint + shake
function buildErrorFrames(): (number | null)[][][] {
  function redTint(g: (number | null)[][]): (number | null)[][] {
    return g.map((row) =>
      row.map((v) => {
        if (v === 2 || v === 3 || v === 4) return 8;
        return v;
      })
    );
  }

  const f0 = redTint(buildBaseFrame());
  f0[0][11] = 8; f0[0][12] = 8;

  const f1base = redTint(buildBaseFrame());
  f1base[0][11] = 8; f1base[0][12] = 8;
  const f1 = emptyGrid();
  for (let r = 0; r < 32; r++) {
    for (let c = 0; c < 24; c++) {
      const src = c - 1;
      if (src >= 0 && src < 24) f1[r][c] = f1base[r][src];
    }
  }

  return [f0, f1];
}

export const uiUxDesignerCharacter: CharacterData = {
  agentId: 'ui-ux-designer',
  displayName: 'UI/UX Designer',
  palette: [
    '#F5D0B5', // 0: skin light
    '#E8A87C', // 1: skin shadow
    '#A855F7', // 2: purple top (main)
    '#7E22CE', // 3: dark purple trim
    '#1A1A2E', // 4: navy (dark pants/hair)
    '#FFFFFF', // 5: white
    '#4B2840', // 6: dark plum hair
    '#F59E0B', // 7: gold / pen tip
    '#EF4444', // 8: red (error)
    '#000000', // 9: black
  ],
  animations: {
    idle: {
      frames: buildIdleFrames(),
      frameRate: 2,
      loop: true,
    },
    working: {
      frames: buildWorkingFrames(),
      frameRate: 4,
      loop: true,
    },
    wandering: {
      frames: buildWalkFrames(false),
      frameRate: 6,
      loop: true,
    },
    delivering: {
      frames: buildWalkFrames(true),
      frameRate: 8,
      loop: true,
    },
    waiting: {
      frames: buildWaitingFrames(),
      frameRate: 2,
      loop: true,
    },
    error: {
      frames: buildErrorFrames(),
      frameRate: 4,
      loop: true,
    },
  },
};
