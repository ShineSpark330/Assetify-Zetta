import { CharacterState, AnimationKeyframe, PicrewMakerPreset } from '../../types';

export interface MotionPresetDefinition {
  id: string;
  name: string;
  category: 'expression' | 'idle' | 'action' | 'special';
  description: string;
  icon: string;
  fps: number;
  generate: (baseState: CharacterState, preset: PicrewMakerPreset) => AnimationKeyframe[];
}

/**
 * Creates a clean, deep clone of the character state ensuring transforms are reset to standard base values
 * so animations always start from a healthy, un-corrupted pose.
 */
function cloneSanitizedBaseState(baseState: CharacterState): CharacterState {
  const cloned: CharacterState = JSON.parse(JSON.stringify(baseState));
  if (!cloned.selections) {
    cloned.selections = {};
  }
  Object.keys(cloned.selections).forEach((catId) => {
    const sel = cloned.selections[catId];
    if (sel && sel.transform) {
      // Ensure scale and dimensions are sane (repair any previous corrupted state)
      if (typeof sel.transform.scale !== 'number' || isNaN(sel.transform.scale) || sel.transform.scale <= 0) {
        sel.transform.scale = 1;
      }
      sel.transform.scaleX = 1;
      sel.transform.scaleY = 1;
      sel.transform.flipX = false;
      sel.transform.flipY = false;
      sel.transform.skewX = 0;
      sel.transform.skewY = 0;
      sel.transform.rotation = 0;
      sel.transform.symmetricRotation = 0;
      sel.transform.x = 0;
      sel.transform.y = 0;
      sel.transform.pivotX = 0;
      sel.transform.pivotY = 0;
    }
  });
  return cloned;
}

export const MOTION_PRESETS: MotionPresetDefinition[] = [
  // 1. Natural Eye Blink
  {
    id: 'natural-blink',
    name: 'Natural Eye Blink',
    category: 'expression',
    description: 'Natural eye blink cycle with eyelid closure, iris masking, and eyebrow dip.',
    icon: '👁️',
    fps: 8,
    generate: (baseState, preset) => {
      const cleanBase = cloneSanitizedBaseState(baseState);
      const eyeItems = preset.items.filter((i) => i.categoryId === 'eyes');
      const closedEyeItem =
        eyeItems.find(
          (i) =>
            i.name.toLowerCase().includes('closed') ||
            i.name.toLowerCase().includes('curved') ||
            i.name.toLowerCase().includes('shut') ||
            i.name.toLowerCase().includes('happy') ||
            i.id.includes('closed')
        ) || eyeItems[2] || eyeItems[1];

      // Frame 1: Eyes Open (Long rest)
      const f1: CharacterState = JSON.parse(JSON.stringify(cleanBase));

      // Frame 2: Half Blink (Squash eyelids & iris halfway)
      const f2: CharacterState = JSON.parse(JSON.stringify(cleanBase));
      if (f2.selections['eyes']) {
        f2.selections['eyes'].transform.scaleY = 0.45;
        f2.selections['eyes'].transform.y = 1;
      }
      if (f2.selections['iris']) {
        f2.selections['iris'].transform.scaleY = 0.45;
        f2.selections['iris'].transform.y = 1;
      }
      if (f2.selections['eyebrows']) {
        f2.selections['eyebrows'].transform.y = 1;
      }

      // Frame 3: Fully Closed Eyes (Use closed eye line item & hide iris so it doesn't leak through)
      const f3: CharacterState = JSON.parse(JSON.stringify(cleanBase));
      if (f3.selections['eyes']) {
        if (closedEyeItem) {
          f3.selections['eyes'].itemId = closedEyeItem.id;
          f3.selections['eyes'].transform.scaleY = 1.0;
          f3.selections['eyes'].transform.y = 0;
        } else {
          f3.selections['eyes'].transform.scaleY = 0.08;
          f3.selections['eyes'].transform.y = 2;
        }
      }
      if (f3.selections['iris']) {
        // Hide iris during closed eyelids
        f3.selections['iris'].itemId = null;
      }
      if (f3.selections['eyebrows']) {
        f3.selections['eyebrows'].transform.y = 2;
      }

      // Frame 4: Re-opening (Expanding eyes & iris)
      const f4: CharacterState = JSON.parse(JSON.stringify(cleanBase));
      if (f4.selections['eyes']) {
        f4.selections['eyes'].transform.scaleY = 0.65;
        f4.selections['eyes'].transform.y = 1;
      }
      if (f4.selections['iris']) {
        f4.selections['iris'].transform.scaleY = 0.65;
        f4.selections['iris'].transform.y = 1;
      }
      if (f4.selections['eyebrows']) {
        f4.selections['eyebrows'].transform.y = 1;
      }

      // Frame 5: Fully Open Recovery
      const f5: CharacterState = JSON.parse(JSON.stringify(cleanBase));

      const now = Date.now();
      return [
        { id: `kf-blink-${now}-1`, name: 'Eyes Open', durationMs: 1100, state: f1 },
        { id: `kf-blink-${now}-2`, name: 'Half Blink', durationMs: 70, state: f2 },
        { id: `kf-blink-${now}-3`, name: 'Closed Eyes', durationMs: 120, state: f3 },
        { id: `kf-blink-${now}-4`, name: 'Reopen', durationMs: 80, state: f4 },
        { id: `kf-blink-${now}-5`, name: 'Open Pause', durationMs: 350, state: f5 },
      ];
    },
  },

  // 2. Playful Wink & Smile
  {
    id: 'cute-wink',
    name: 'Cute Wink & Smile',
    category: 'expression',
    description: 'Charming single-eye wink with subtle head tilt and gentle smile.',
    icon: '😉',
    fps: 8,
    generate: (baseState, preset) => {
      const cleanBase = cloneSanitizedBaseState(baseState);
      const mouthItems = preset.items.filter((i) => i.categoryId === 'mouth');
      const smileMouth =
        mouthItems.find(
          (i) =>
            i.name.toLowerCase().includes('smile') ||
            i.name.toLowerCase().includes('laugh') ||
            i.name.toLowerCase().includes('cat')
        ) || mouthItems[0];

      // Frame 1: Open Rest
      const f1: CharacterState = JSON.parse(JSON.stringify(cleanBase));

      // Frame 2: Wink Start (Head tilts right 3°, left eye squashes)
      const f2: CharacterState = JSON.parse(JSON.stringify(cleanBase));
      Object.keys(f2.selections).forEach((catId) => {
        if (catId !== 'background') {
          f2.selections[catId].transform.rotation = 2;
          f2.selections[catId].transform.x = 1;
        }
      });
      if (f2.selections['eyes']) {
        f2.selections['eyes'].transform.scaleY = 0.5;
      }
      if (f2.selections['iris']) {
        f2.selections['iris'].transform.scaleY = 0.5;
      }

      // Frame 3: Peak Wink (Left eye shut, right eye sparkles, head tilts 5°, smile)
      const f3: CharacterState = JSON.parse(JSON.stringify(cleanBase));
      Object.keys(f3.selections).forEach((catId) => {
        if (catId !== 'background') {
          f3.selections[catId].transform.rotation = 5;
          f3.selections[catId].transform.x = 3;
        }
      });
      if (f3.selections['eyes']) {
        f3.selections['eyes'].transform.scaleY = 0.1;
        f3.selections['eyes'].transform.y = 2;
      }
      if (f3.selections['iris']) {
        f3.selections['iris'].itemId = null;
      }
      if (f3.selections['eyebrows']) {
        f3.selections['eyebrows'].transform.y = 2;
      }
      if (f3.selections['mouth'] && smileMouth) {
        f3.selections['mouth'].itemId = smileMouth.id;
      }

      // Frame 4: Hold Wink
      const f4: CharacterState = JSON.parse(JSON.stringify(f3));

      // Frame 5: Return to Center
      const f5: CharacterState = JSON.parse(JSON.stringify(cleanBase));
      Object.keys(f5.selections).forEach((catId) => {
        if (catId !== 'background') {
          f5.selections[catId].transform.rotation = 2;
          f5.selections[catId].transform.x = 1;
        }
      });

      const now = Date.now();
      return [
        { id: `kf-wink-${now}-1`, name: 'Rest', durationMs: 800, state: f1 },
        { id: `kf-wink-${now}-2`, name: 'Wink In', durationMs: 90, state: f2 },
        { id: `kf-wink-${now}-3`, name: 'Wink Peak', durationMs: 400, state: f3 },
        { id: `kf-wink-${now}-4`, name: 'Hold Wink', durationMs: 250, state: f4 },
        { id: `kf-wink-${now}-5`, name: 'Wink Out', durationMs: 110, state: f5 },
      ];
    },
  },

  // 3. Idle Breathing & Bob
  {
    id: 'idle-breathing',
    name: 'Idle Breathing & Bob',
    category: 'idle',
    description: 'Smooth 6-frame gentle breathing and cohesive vertical body bobbing.',
    icon: '✨',
    fps: 8,
    generate: (baseState) => {
      const cleanBase = cloneSanitizedBaseState(baseState);
      const offsets = [
        { y: 0, hairRot: 0, wingsSym: 0, duration: 250, name: 'Rest' },
        { y: -2, hairRot: 1, wingsSym: 4, duration: 220, name: 'Inhale Start' },
        { y: -5, hairRot: 2, wingsSym: 8, duration: 280, name: 'Peak Inhale' },
        { y: -3, hairRot: 1, wingsSym: 4, duration: 220, name: 'Exhale Start' },
        { y: 0, hairRot: 0, wingsSym: 0, duration: 250, name: 'Rest Pose' },
        { y: 2, hairRot: -1, wingsSym: -4, duration: 220, name: 'Settle Ground' },
      ];

      const now = Date.now();
      return offsets.map((off, idx) => {
        const frameState: CharacterState = JSON.parse(JSON.stringify(cleanBase));
        Object.keys(frameState.selections).forEach((catId) => {
          if (catId === 'background') return;
          const sel = frameState.selections[catId];
          sel.transform.y = off.y;

          if (catId === 'hair_back' || catId === 'hair_front') {
            sel.transform.rotation = off.hairRot;
          }
          if (catId === 'wings_back') {
            sel.transform.symmetricRotation = off.wingsSym;
          }
        });

        return {
          id: `kf-breath-${now}-${idx}`,
          name: off.name,
          durationMs: off.duration,
          state: frameState,
        };
      });
    },
  },

  // 4. Happy Bounce & Hop
  {
    id: 'happy-bounce',
    name: 'Happy Bounce & Hop',
    category: 'action',
    description: 'Energetic bounce jump with natural squash & stretch physics.',
    icon: '🦘',
    fps: 10,
    generate: (baseState) => {
      const cleanBase = cloneSanitizedBaseState(baseState);
      const hopSteps = [
        { y: 0, scaleX: 1.0, scaleY: 1.0, duration: 160, name: 'Anticipation' },
        { y: 4, scaleX: 1.06, scaleY: 0.94, duration: 100, name: 'Squash Down' },
        { y: -14, scaleX: 0.95, scaleY: 1.06, duration: 110, name: 'Launch Up' },
        { y: -24, scaleX: 0.97, scaleY: 1.03, duration: 150, name: 'Apex Jump' },
        { y: -10, scaleX: 0.96, scaleY: 1.05, duration: 100, name: 'Fall Down' },
        { y: 6, scaleX: 1.08, scaleY: 0.92, duration: 110, name: 'Land Squash' },
        { y: 0, scaleX: 1.0, scaleY: 1.0, duration: 180, name: 'Recovery' },
      ];

      const now = Date.now();
      return hopSteps.map((step, idx) => {
        const frameState: CharacterState = JSON.parse(JSON.stringify(cleanBase));
        Object.keys(frameState.selections).forEach((catId) => {
          if (catId === 'background') return;
          const sel = frameState.selections[catId];
          sel.transform.y = step.y;
          sel.transform.scaleX = step.scaleX;
          sel.transform.scaleY = step.scaleY;
        });

        return {
          id: `kf-bounce-${now}-${idx}`,
          name: step.name,
          durationMs: step.duration,
          state: frameState,
        };
      });
    },
  },

  // 5. Talking / Lip Sync
  {
    id: 'talking-loop',
    name: 'Talking / Lip Sync',
    category: 'expression',
    description: 'Phoneme mouth movement loop for dialogue, voice acting, and streaming.',
    icon: '🗣️',
    fps: 8,
    generate: (baseState, preset) => {
      const cleanBase = cloneSanitizedBaseState(baseState);
      const mouthItems = preset.items.filter((i) => i.categoryId === 'mouth');
      const openMouth =
        mouthItems.find(
          (i) =>
            i.name.toLowerCase().includes('open') ||
            i.name.toLowerCase().includes('laugh') ||
            i.id.includes('open')
        ) || mouthItems[2] || mouthItems[0];
      const smallMouth =
        mouthItems.find(
          (i) =>
            i.name.toLowerCase().includes('cat') ||
            i.name.toLowerCase().includes('o') ||
            i.name.toLowerCase().includes('circle')
        ) || mouthItems[1] || mouthItems[0];
      const closedMouth = cleanBase.selections['mouth']?.itemId || mouthItems[0]?.id;

      const steps = [
        { itemId: closedMouth, scaleY: 1.0, headY: 0, duration: 180, name: 'Closed Rest' },
        { itemId: openMouth?.id || closedMouth, scaleY: 1.15, headY: 1, duration: 150, name: 'Wide Open ("Ah")' },
        { itemId: smallMouth?.id || closedMouth, scaleY: 0.9, headY: 0, duration: 140, name: 'O-Shape ("Oh")' },
        { itemId: openMouth?.id || closedMouth, scaleY: 1.05, headY: 1, duration: 140, name: 'Mid Open ("Eh")' },
        { itemId: closedMouth, scaleY: 1.0, headY: 0, duration: 200, name: 'Rest Pause' },
      ];

      const now = Date.now();
      return steps.map((s, idx) => {
        const frameState: CharacterState = JSON.parse(JSON.stringify(cleanBase));
        if (frameState.selections['mouth']) {
          frameState.selections['mouth'].itemId = s.itemId || null;
          frameState.selections['mouth'].transform.scaleY = s.scaleY;
        }
        if (s.headY !== 0) {
          ['hair_front', 'eyes', 'iris', 'eyebrows', 'nose'].forEach((cat) => {
            if (frameState.selections[cat]) {
              frameState.selections[cat].transform.y = s.headY;
            }
          });
        }
        return {
          id: `kf-talk-${now}-${idx}`,
          name: s.name,
          durationMs: s.duration,
          state: frameState,
        };
      });
    },
  },

  // 6. Head Tilt & Sway
  {
    id: 'head-tilt-sway',
    name: 'Head Tilt & Sway',
    category: 'idle',
    description: 'Charming head tilting and rhythmic side-to-side sway.',
    icon: '🎵',
    fps: 8,
    generate: (baseState) => {
      const cleanBase = cloneSanitizedBaseState(baseState);
      const angles = [
        { rot: 0, x: 0, duration: 180, name: 'Center' },
        { rot: 3, x: 2, duration: 220, name: 'Tilt Right' },
        { rot: 6, x: 4, duration: 240, name: 'Peak Right' },
        { rot: 3, x: 2, duration: 180, name: 'Return Center' },
        { rot: 0, x: 0, duration: 160, name: 'Center Rest' },
        { rot: -3, x: -2, duration: 220, name: 'Tilt Left' },
        { rot: -6, x: -4, duration: 240, name: 'Peak Left' },
        { rot: -3, x: -2, duration: 180, name: 'Return Center' },
      ];

      const now = Date.now();
      return angles.map((a, idx) => {
        const frameState: CharacterState = JSON.parse(JSON.stringify(cleanBase));
        Object.keys(frameState.selections).forEach((catId) => {
          if (catId === 'background') return;
          const sel = frameState.selections[catId];
          sel.transform.rotation = a.rot;
          sel.transform.x = a.x;
        });

        return {
          id: `kf-tilt-${now}-${idx}`,
          name: a.name,
          durationMs: a.duration,
          state: frameState,
        };
      });
    },
  },

  // 7. Wing Flap & Flutter
  {
    id: 'wing-flap-tail',
    name: 'Wing Flap & Flutter',
    category: 'action',
    description: 'Symmetrical wing flapping and flutter oscillation.',
    icon: '🪽',
    fps: 8,
    generate: (baseState) => {
      const cleanBase = cloneSanitizedBaseState(baseState);
      const flapSteps = [
        { wingSymRot: 0, wingY: 0, hairRot: 0, duration: 150, name: 'Wings Rest' },
        { wingSymRot: 18, wingY: -3, hairRot: 2, duration: 120, name: 'Upstroke Start' },
        { wingSymRot: 32, wingY: -6, hairRot: 3, duration: 150, name: 'High Wing Flap' },
        { wingSymRot: -12, wingY: 2, hairRot: -1, duration: 110, name: 'Downstroke Thrust' },
        { wingSymRot: -24, wingY: 4, hairRot: -2, duration: 130, name: 'Full Downstroke' },
        { wingSymRot: -6, wingY: 1, hairRot: 0, duration: 120, name: 'Wing Recovery' },
      ];

      const now = Date.now();
      return flapSteps.map((step, idx) => {
        const frameState: CharacterState = JSON.parse(JSON.stringify(cleanBase));
        if (frameState.selections['wings_back']) {
          frameState.selections['wings_back'].transform.symmetricRotation = step.wingSymRot;
          frameState.selections['wings_back'].transform.y = step.wingY;
        }
        if (frameState.selections['hair_back']) {
          frameState.selections['hair_back'].transform.rotation = step.hairRot;
        }

        return {
          id: `kf-flap-${now}-${idx}`,
          name: step.name,
          durationMs: step.duration,
          state: frameState,
        };
      });
    },
  },

  // 8. Shiver / Vibration
  {
    id: 'shiver-vibe',
    name: 'Shiver / Vibration',
    category: 'special',
    description: 'Rapid trembling jitter for cold or shocked comedic expressions.',
    icon: '🥶',
    fps: 16,
    generate: (baseState) => {
      const cleanBase = cloneSanitizedBaseState(baseState);
      const jitters = [
        { x: -2, y: 1, rot: -1.5, duration: 60, name: 'Jitter Left' },
        { x: 2, y: -1, rot: 1.5, duration: 60, name: 'Jitter Right' },
        { x: -1, y: -1, rot: -1, duration: 60, name: 'Tremble Up' },
        { x: 1, y: 1, rot: 1, duration: 60, name: 'Tremble Down' },
        { x: -2, y: 0, rot: -1.5, duration: 60, name: 'Jolt Left' },
        { x: 2, y: 0, rot: 1.5, duration: 60, name: 'Jolt Right' },
      ];

      const now = Date.now();
      return jitters.map((j, idx) => {
        const frameState: CharacterState = JSON.parse(JSON.stringify(cleanBase));
        Object.keys(frameState.selections).forEach((catId) => {
          if (catId === 'background') return;
          const sel = frameState.selections[catId];
          sel.transform.x = j.x;
          sel.transform.y = j.y;
          sel.transform.rotation = j.rot;
        });

        return {
          id: `kf-shiver-${now}-${idx}`,
          name: j.name,
          durationMs: j.duration,
          state: frameState,
        };
      });
    },
  },

  // 9. 360° Horizontal Spin Turn
  {
    id: 'spin-360',
    name: '360° Spin Turn',
    category: 'special',
    description: '3D horizontal turntable spin showcasing front, sides, and back angles cleanly.',
    icon: '🔄',
    fps: 8,
    generate: (baseState) => {
      const cleanBase = cloneSanitizedBaseState(baseState);
      const faceCategories = ['eyes', 'iris', 'eyebrows', 'nose', 'mouth', 'accessories'];

      const steps = [
        {
          name: '0° Front View',
          duration: 160,
          scaleX: 1.0,
          shiftX: 0,
          showFace: true,
          faceScaleX: 1.0,
          faceShiftX: 0,
        },
        {
          name: '45° Turn Right',
          duration: 130,
          scaleX: 0.75,
          shiftX: -6,
          showFace: true,
          faceScaleX: 0.65,
          faceShiftX: -12,
        },
        {
          name: '90° Side Profile',
          duration: 120,
          scaleX: 0.35,
          shiftX: -10,
          showFace: true,
          faceScaleX: 0.2,
          faceShiftX: -16,
        },
        {
          name: '135° Back Right',
          duration: 130,
          scaleX: -0.75,
          shiftX: -6,
          showFace: false,
          faceScaleX: 0,
          faceShiftX: 0,
        },
        {
          name: '180° Full Back View',
          duration: 160,
          scaleX: -1.0,
          shiftX: 0,
          showFace: false,
          faceScaleX: 0,
          faceShiftX: 0,
        },
        {
          name: '225° Back Left',
          duration: 130,
          scaleX: -0.75,
          shiftX: 6,
          showFace: false,
          faceScaleX: 0,
          faceShiftX: 0,
        },
        {
          name: '270° Side Profile Left',
          duration: 120,
          scaleX: 0.35,
          shiftX: 10,
          showFace: true,
          faceScaleX: 0.2,
          faceShiftX: 16,
        },
        {
          name: '315° Turn Left',
          duration: 130,
          scaleX: 0.75,
          shiftX: 6,
          showFace: true,
          faceScaleX: 0.65,
          faceShiftX: 12,
        },
      ];

      const now = Date.now();
      return steps.map((step, idx) => {
        const frameState: CharacterState = JSON.parse(JSON.stringify(cleanBase));

        // Face handling
        faceCategories.forEach((catId) => {
          if (frameState.selections[catId]) {
            if (!step.showFace) {
              frameState.selections[catId].itemId = null; // Hide cleanly on rear view
            } else {
              frameState.selections[catId].transform.scaleX = step.faceScaleX;
              frameState.selections[catId].transform.x = step.faceShiftX;
            }
          }
        });

        // Hide front hair bangs on full rear angle (180°)
        if (!step.showFace && frameState.selections['hair_front']) {
          frameState.selections['hair_front'].itemId = null;
        }

        // Body & remaining layers
        Object.keys(frameState.selections).forEach((catId) => {
          if (catId === 'background' || faceCategories.includes(catId)) return;
          const sel = frameState.selections[catId];
          if (sel) {
            sel.transform.scaleX = step.scaleX;
            sel.transform.x = step.shiftX;
          }
        });

        return {
          id: `kf-spin-${now}-${idx}`,
          name: step.name,
          durationMs: step.duration,
          state: frameState,
        };
      });
    },
  },

  // 10. 360° Somersault / Cartwheel Roll
  {
    id: 'spin-somersault-360',
    name: '360° Barrel Roll',
    category: 'special',
    description: 'Full 360° cartwheel rotation around the avatar center without distortion.',
    icon: '🤸',
    fps: 8,
    generate: (baseState) => {
      const cleanBase = cloneSanitizedBaseState(baseState);
      const angles = [
        { rot: 0, name: '0° Upright', duration: 125 },
        { rot: 45, name: '45° Spin', duration: 125 },
        { rot: 90, name: '90° Sideways', duration: 125 },
        { rot: 135, name: '135° Inverted', duration: 125 },
        { rot: 180, name: '180° Upside Down', duration: 125 },
        { rot: 225, name: '225° Inverted', duration: 125 },
        { rot: 270, name: '270° Sideways', duration: 125 },
        { rot: 315, name: '315° Recovery', duration: 125 },
      ];

      const now = Date.now();
      return angles.map((step, idx) => {
        const frameState: CharacterState = JSON.parse(JSON.stringify(cleanBase));
        Object.keys(frameState.selections).forEach((catId) => {
          if (catId !== 'background') {
            const sel = frameState.selections[catId];
            if (sel) {
              sel.transform.rotation = step.rot;
              sel.transform.x = 0;
              sel.transform.y = 0;
              sel.transform.scaleX = 1;
              sel.transform.scaleY = 1;
              sel.transform.pivotX = 0;
              sel.transform.pivotY = 0;
            }
          }
        });

        return {
          id: `kf-roll-${now}-${idx}`,
          name: step.name,
          durationMs: step.duration,
          state: frameState,
        };
      });
    },
  },

  // 11. Look Around & Glance
  {
    id: 'look-around-glance',
    name: 'Look Around & Glance',
    category: 'idle',
    description: 'Natural eye and head scanning from left to right.',
    icon: '👀',
    fps: 8,
    generate: (baseState) => {
      const cleanBase = cloneSanitizedBaseState(baseState);
      const glances = [
        { eyeX: 0, headX: 0, headRot: 0, duration: 300, name: 'Center Forward' },
        { eyeX: 6, headX: 3, headRot: 2, duration: 350, name: 'Glance Right' },
        { eyeX: 0, headX: 0, headRot: 0, duration: 220, name: 'Return Center' },
        { eyeX: -6, headX: -3, headRot: -2, duration: 350, name: 'Glance Left' },
        { eyeX: 0, headX: 0, headRot: 0, duration: 250, name: 'Settle Center' },
      ];

      const now = Date.now();
      return glances.map((g, idx) => {
        const frameState: CharacterState = JSON.parse(JSON.stringify(cleanBase));
        ['eyes', 'iris'].forEach((catId) => {
          if (frameState.selections[catId]) {
            frameState.selections[catId].transform.x = g.eyeX;
          }
        });

        ['hair_front', 'eyebrows', 'nose', 'mouth', 'accessories', 'horns'].forEach((catId) => {
          if (frameState.selections[catId]) {
            frameState.selections[catId].transform.x = g.headX;
            frameState.selections[catId].transform.rotation = g.headRot;
          }
        });

        return {
          id: `kf-glance-${now}-${idx}`,
          name: g.name,
          durationMs: g.duration,
          state: frameState,
        };
      });
    },
  },

  // 12. Agreeing Head Nod
  {
    id: 'head-nod',
    name: 'Happy Head Nod',
    category: 'idle',
    description: 'Enthusiastic double head nod expressing agreement and joy.',
    icon: '😊',
    fps: 8,
    generate: (baseState) => {
      const cleanBase = cloneSanitizedBaseState(baseState);
      const nods = [
        { y: 0, rot: 0, duration: 180, name: 'Rest' },
        { y: 5, rot: 2, duration: 140, name: 'Nod Down 1' },
        { y: -1, rot: -1, duration: 140, name: 'Nod Up 1' },
        { y: 4, rot: 1, duration: 130, name: 'Nod Down 2' },
        { y: 0, rot: 0, duration: 220, name: 'Settle' },
      ];

      const now = Date.now();
      return nods.map((n, idx) => {
        const frameState: CharacterState = JSON.parse(JSON.stringify(cleanBase));
        ['hair_front', 'hair_back', 'eyes', 'iris', 'eyebrows', 'nose', 'mouth', 'ears', 'horns', 'accessories'].forEach((catId) => {
          if (frameState.selections[catId]) {
            frameState.selections[catId].transform.y = n.y;
            frameState.selections[catId].transform.rotation = n.rot;
          }
        });

        return {
          id: `kf-nod-${now}-${idx}`,
          name: n.name,
          durationMs: n.duration,
          state: frameState,
        };
      });
    },
  },
];
