/**
 * Level definitions for Tank Trail.
 * Level 1: Easy, hazard-free military training ground with a beginner tutorial.
 * Level 2: Full desert outpost with obstacles and deadly hazards.
 * Level 3: Rocky outpost with more obstacles, moving hazards, and the first enemy tank.
 */
export const LEVELS = [
  {
    id: 'training',
    name: 'Level 1: Training Ground',
    timeLimit: 90,
    spawn: { x: 110, y: 300, angle: 0 },
    tutorial: true,
    obstacles: [
      { id: 'train-crates-nw', type: 'crates', x: 250, y: 120, w: 80, h: 44 },
      { id: 'train-sandbags-n', type: 'sandbags', x: 430, y: 180, w: 36, h: 68 },
      { id: 'train-barrier-s', type: 'barrier', x: 300, y: 360, w: 72, h: 24 },
      { id: 'train-crates-se', type: 'crates', x: 560, y: 140, w: 80, h: 44 },
    ],
    hazards: [],
    enemies: [],
    objectiveDefs: [
      { id: 'cp-a', label: 'A', x: 340, y: 230, radius: 26 },
      { id: 'cp-b', label: 'B', x: 560, y: 370, radius: 26 },
    ],
    finishZone: { x: 785, y: 300, w: 84, h: 84 },
  },
  {
    id: 'desert',
    name: 'Level 2: Desert Outpost',
    timeLimit: 60,
    spawn: { x: 450, y: 300, angle: 0 },
    tutorial: false,
    // null tells Battlefield / HazardManager / Mission to use their full default layouts
    obstacles: null,
    hazards: null,
    enemies: [],
    objectiveDefs: null,
    finishZone: null,
  },
  {
    id: 'rocky-outpost',
    name: 'Level 3: Rocky Outpost',
    timeLimit: 70,
    spawn: { x: 96, y: 300, angle: 0 },
    tutorial: false,
    obstacles: [
      { id: 'ro-rock-nw', type: 'rock', x: 150, y: 80, w: 84, h: 68 },
      { id: 'ro-rock-sw', type: 'rock', x: 150, y: 452, w: 84, h: 68 },
      { id: 'ro-bunker-n', type: 'bunker', x: 370, y: 100, w: 92, h: 56 },
      { id: 'ro-sandbags-c', type: 'sandbags', x: 290, y: 266, w: 36, h: 68 },
      { id: 'ro-rock-c', type: 'rock', x: 430, y: 264, w: 72, h: 72 },
      { id: 'ro-barrier-s', type: 'barrier', x: 330, y: 430, w: 68, h: 24 },
      { id: 'ro-crates-ne', type: 'crates', x: 560, y: 84, w: 84, h: 44 },
      { id: 'ro-bunker-se', type: 'bunker', x: 650, y: 442, w: 92, h: 60 },
    ],
    hazards: [
      { id: 'ro-mine-1', type: 'mine', x: 246, y: 196, radius: 13 },
      { id: 'ro-barrel-1', type: 'barrel', x: 528, y: 192, radius: 15 },
      { id: 'ro-mine-2', type: 'mine', x: 440, y: 396, radius: 13 },
      {
        id: 'ro-patrol-1',
        type: 'moving_obstacle',
        x: 366,
        y: 230,
        w: 28,
        h: 28,
        axis: 'y',
        min: 186,
        max: 390,
        speed: 62,
        dir: 1,
      },
      { id: 'ro-acid', type: 'env_hazard', variant: 'acid', x: 760, y: 164, radius: 22 },
    ],
    enemies: [
      {
        id: 'ro-enemy-1',
        speed: 68,
        waypoints: [
          { x: 608, y: 215 },
          { x: 608, y: 385 },
        ],
      },
    ],
    objectiveDefs: [
      { id: 'ro-a', label: 'A', x: 290, y: 120, radius: 22 },
      { id: 'ro-b', label: 'B', x: 496, y: 486, radius: 22 },
      { id: 'ro-c', label: 'C', x: 688, y: 120, radius: 22 },
    ],
    finishZone: { x: 800, y: 300, w: 72, h: 72 },
  },
];
