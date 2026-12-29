/**
 * Level definitions for Tank Trail.
 * Level 1 is an easy, hazard-free military training ground with a beginner tutorial.
 * Level 2 preserves the full desert outpost with obstacles and deadly hazards.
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
    objectiveDefs: null,
    finishZone: null,
  },
];
