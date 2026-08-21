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

export const MOTION_PRESETS: MotionPresetDefinition[] = [
  {
    id: 'natural-blink',
    name: 'Natural Eye Blink',
    category: 'expression',
    description: '4-frame natural eye blink cycle with squash and pause.',
    icon: '👁️',
    fps: 8,
    generate: (baseState, preset) => {
      // Find eyes category and alternative items if available
      const eyeCat = preset.categories.find(c => c.id === 'eyes');
      const eyeItems = preset.items.filter(i => i.categoryId === 'eyes');
      const closedEyeItem = eyeItems.find(i => i.name.toLowerCase().includes('closed') || i.name.toLowerCase().includes('wink') || i.name.toLowerCase().includes('shut')) || eyeItems[1];

      const baseCopy1: CharacterState = JSON.parse(JSON.stringify(baseState));
      const baseCopy2: CharacterState = JSON.parse(JSON.stringify(baseState));
      const baseCopy3: CharacterState = JSON.parse(JSON.stringify(baseState));
      const baseCopy4: CharacterState = JSON.parse(JSON.stringify(baseState));

      // Frame 1: Open Eyes (Held for longer)
      // Frame 2: Half Blink (Squash eyes scaleY to 0.4)
      if (baseCopy2.selections['eyes']) {
        baseCopy2.selections['eyes'].transform = {
          ...baseCopy2.selections['eyes'].transform,
          scaleY: (baseCopy2.selections['eyes'].transform.scaleY || 1) * 0.45,
          y: baseCopy2.selections['eyes'].transform.y + 2,
        };
      }

      // Frame 3: Fully Closed Eyes (either closed eye item or scaleY 0.05)
      if (baseCopy3.selections['eyes']) {
        if (closedEyeItem) {
          baseCopy3.selections['eyes'].itemId = closedEyeItem.id;
        } else {
          baseCopy3.selections['eyes'].transform = {
            ...baseCopy3.selections['eyes'].transform,
            scaleY: (baseCopy3.selections['eyes'].transform.scaleY || 1) * 0.1,
            y: baseCopy3.selections['eyes'].transform.y + 4,
          };
        }
      }

      // Frame 4: Recovering / Opening (scaleY 0.65)
      if (baseCopy4.selections['eyes']) {
        baseCopy4.selections['eyes'].transform = {
          ...baseCopy4.selections['eyes'].transform,
          scaleY: (baseCopy4.selections['eyes'].transform.scaleY || 1) * 0.65,
          y: baseCopy4.selections['eyes'].transform.y + 1,
        };
      }

      return [
        { id: `kf-${Date.now()}-1`, name: 'Eyes Open', durationMs: 900, state: baseCopy1 },
        { id: `kf-${Date.now()}-2`, name: 'Half Blink', durationMs: 80, state: baseCopy2 },
        { id: `kf-${Date.now()}-3`, name: 'Closed Eyes', durationMs: 140, state: baseCopy3 },
        { id: `kf-${Date.now()}-4`, name: 'Eyes Reopen', durationMs: 90, state: baseCopy4 },
      ];
    },
  },
  {
    id: 'idle-breathing',
    name: 'Idle Breathing & Bob',
    category: 'idle',
    description: 'Smooth 6-frame gentle breathing and vertical chest oscillation.',
    icon: '✨',
    fps: 8,
    generate: (baseState) => {
      const offsets = [
        { y: 0, scaleY: 1.0, scaleX: 1.0, duration: 250, name: 'Rest' },
        { y: -2, scaleY: 1.02, scaleX: 0.99, duration: 200, name: 'Inhale Start' },
        { y: -5, scaleY: 1.04, scaleX: 0.98, duration: 300, name: 'Deep Inhale' },
        { y: -3, scaleY: 1.03, scaleX: 0.99, duration: 220, name: 'Exhale Start' },
        { y: 0, scaleY: 1.0, scaleX: 1.0, duration: 250, name: 'Rest Pose' },
        { y: 1, scaleY: 0.98, scaleX: 1.01, duration: 200, name: 'Settle' },
      ];

      return offsets.map((off, idx) => {
        const frameState: CharacterState = JSON.parse(JSON.stringify(baseState));
        // Apply breathing transform to character parts (excluding background)
        Object.keys(frameState.selections).forEach(catId => {
          if (catId !== 'background') {
            const sel = frameState.selections[catId];
            sel.transform = {
              ...sel.transform,
              y: sel.transform.y + off.y,
              scaleY: (sel.transform.scaleY ?? sel.transform.scale ?? 1) * off.scaleY,
              scaleX: (sel.transform.scaleX ?? sel.transform.scale ?? 1) * off.scaleX,
            };
          }
        });

        return {
          id: `kf-breath-${Date.now()}-${idx}`,
          name: off.name,
          durationMs: off.duration,
          state: frameState,
        };
      });
    },
  },
  {
    id: 'happy-bounce',
    name: 'Happy Bounce & Hop',
    category: 'action',
    description: 'Energetic bounce with squash & stretch physics.',
    icon: '🦘',
    fps: 10,
    generate: (baseState) => {
      const hopSteps = [
        { y: 0, scaleX: 1.0, scaleY: 1.0, duration: 180, name: 'Anticipation' },
        { y: 4, scaleX: 1.15, scaleY: 0.85, duration: 120, name: 'Squash Down' },
        { y: -16, scaleX: 0.9, scaleY: 1.15, duration: 120, name: 'Launch Up' },
        { y: -26, scaleX: 0.95, scaleY: 1.08, duration: 160, name: 'Apex Jump' },
        { y: -12, scaleX: 0.92, scaleY: 1.12, duration: 110, name: 'Fall Down' },
        { y: 6, scaleX: 1.18, scaleY: 0.82, duration: 130, name: 'Land Squash' },
        { y: 0, scaleX: 1.0, scaleY: 1.0, duration: 200, name: 'Recovery' },
      ];

      return hopSteps.map((step, idx) => {
        const frameState: CharacterState = JSON.parse(JSON.stringify(baseState));
        Object.keys(frameState.selections).forEach(catId => {
          if (catId !== 'background') {
            const sel = frameState.selections[catId];
            sel.transform = {
              ...sel.transform,
              y: sel.transform.y + step.y,
              scaleX: (sel.transform.scaleX ?? sel.transform.scale ?? 1) * step.scaleX,
              scaleY: (sel.transform.scaleY ?? sel.transform.scale ?? 1) * step.scaleY,
            };
          }
        });

        return {
          id: `kf-bounce-${Date.now()}-${idx}`,
          name: step.name,
          durationMs: step.duration,
          state: frameState,
        };
      });
    },
  },
  {
    id: 'talking-loop',
    name: 'Talking / Lip Sync',
    category: 'expression',
    description: 'Phoneme lip movement loop for dialogues and vtubing.',
    icon: '🗣️',
    fps: 8,
    generate: (baseState, preset) => {
      const mouthItems = preset.items.filter(i => i.categoryId === 'mouth');
      const openMouth = mouthItems.find(i => i.name.toLowerCase().includes('open') || i.name.toLowerCase().includes('talk') || i.name.toLowerCase().includes('smile')) || mouthItems[1] || mouthItems[0];
      const smallMouth = mouthItems.find(i => i.name.toLowerCase().includes('o') || i.name.toLowerCase().includes('circle') || i.name.toLowerCase().includes('pout')) || mouthItems[2] || mouthItems[0];

      const steps = [
        { mouthItem: baseState.selections['mouth']?.itemId, scaleY: 1.0, duration: 200, name: 'Closed Mouth' },
        { mouthItem: openMouth?.id, scaleY: 1.25, duration: 160, name: 'Wide Open ("A/E")' },
        { mouthItem: smallMouth?.id, scaleY: 0.9, duration: 150, name: 'O-Shape ("O/U")' },
        { mouthItem: openMouth?.id, scaleY: 1.1, duration: 140, name: 'Small Open' },
        { mouthItem: baseState.selections['mouth']?.itemId, scaleY: 1.0, duration: 220, name: 'Rest Closed' },
      ];

      return steps.map((s, idx) => {
        const frameState: CharacterState = JSON.parse(JSON.stringify(baseState));
        if (frameState.selections['mouth']) {
          if (s.mouthItem) {
            frameState.selections['mouth'].itemId = s.mouthItem;
          }
          frameState.selections['mouth'].transform = {
            ...frameState.selections['mouth'].transform,
            scaleY: (frameState.selections['mouth'].transform.scaleY || 1) * s.scaleY,
          };
        }
        return {
          id: `kf-talk-${Date.now()}-${idx}`,
          name: s.name,
          durationMs: s.duration,
          state: frameState,
        };
      });
    },
  },
  {
    id: 'head-tilt-sway',
    name: 'Head Tilt & Sway',
    category: 'idle',
    description: 'Charming head tilting and rhythmic side-to-side sway.',
    icon: '🎵',
    fps: 8,
    generate: (baseState) => {
      const angles = [
        { rot: 0, x: 0, duration: 200, name: 'Center' },
        { rot: 4, x: 3, duration: 240, name: 'Tilt Right' },
        { rot: 7, x: 5, duration: 260, name: 'Peak Right' },
        { rot: 3, x: 2, duration: 200, name: 'Return Center' },
        { rot: 0, x: 0, duration: 180, name: 'Center Rest' },
        { rot: -4, x: -3, duration: 240, name: 'Tilt Left' },
        { rot: -7, x: -5, duration: 260, name: 'Peak Left' },
        { rot: -3, x: -2, duration: 200, name: 'Return Center' },
      ];

      return angles.map((a, idx) => {
        const frameState: CharacterState = JSON.parse(JSON.stringify(baseState));
        Object.keys(frameState.selections).forEach(catId => {
          if (catId !== 'background') {
            const sel = frameState.selections[catId];
            sel.transform = {
              ...sel.transform,
              rotation: sel.transform.rotation + a.rot,
              x: sel.transform.x + a.x,
            };
          }
        });

        return {
          id: `kf-tilt-${Date.now()}-${idx}`,
          name: a.name,
          durationMs: a.duration,
          state: frameState,
        };
      });
    },
  },
  {
    id: 'wing-flap-tail',
    name: 'Wing Flap & Sway',
    category: 'action',
    description: 'Swaying rotation on wings and accessories using pivot points.',
    icon: '🪽',
    fps: 8,
    generate: (baseState) => {
      const flapSteps = [
        { wingSymRot: 0, wingY: 0, duration: 160, name: 'Wings Rest' },
        { wingSymRot: 18, wingY: -4, duration: 140, name: 'Upstroke Start' },
        { wingSymRot: 28, wingY: -8, duration: 160, name: 'High Wing Flap' },
        { wingSymRot: -14, wingY: 3, duration: 140, name: 'Downstroke Thrust' },
        { wingSymRot: -24, wingY: 6, duration: 150, name: 'Full Downstroke' },
        { wingSymRot: -6, wingY: 1, duration: 140, name: 'Wing Recovery' },
      ];

      return flapSteps.map((step, idx) => {
        const frameState: CharacterState = JSON.parse(JSON.stringify(baseState));
        ['wings', 'wings_back', 'hair_back', 'accessories'].forEach(catId => {
          if (frameState.selections[catId]) {
            const sel = frameState.selections[catId];
            sel.transform = {
              ...sel.transform,
              symmetricRotation: (sel.transform.symmetricRotation || 0) + step.wingSymRot,
              y: sel.transform.y + step.wingY,
            };
          }
        });

        return {
          id: `kf-flap-${Date.now()}-${idx}`,
          name: step.name,
          durationMs: step.duration,
          state: frameState,
        };
      });
    },
  },
  {
    id: 'shiver-vibe',
    name: 'Shiver / Vibration',
    category: 'special',
    description: 'Rapid trembling jitter for cold or shocked comedic expressions.',
    icon: '🥶',
    fps: 16,
    generate: (baseState) => {
      const jitters = [
        { x: -3, y: 1, rot: -1.5, duration: 60, name: 'Jitter Left' },
        { x: 3, y: -1, rot: 1.5, duration: 60, name: 'Jitter Right' },
        { x: -2, y: -1, rot: -1, duration: 60, name: 'Tremble Up' },
        { x: 2, y: 1, rot: 1, duration: 60, name: 'Tremble Down' },
        { x: -4, y: 0, rot: -2, duration: 60, name: 'Big Jolt L' },
        { x: 4, y: 0, rot: 2, duration: 60, name: 'Big Jolt R' },
      ];

      return jitters.map((j, idx) => {
        const frameState: CharacterState = JSON.parse(JSON.stringify(baseState));
        Object.keys(frameState.selections).forEach(catId => {
          if (catId !== 'background') {
            const sel = frameState.selections[catId];
            sel.transform = {
              ...sel.transform,
              x: sel.transform.x + j.x,
              y: sel.transform.y + j.y,
              rotation: sel.transform.rotation + j.rot,
            };
          }
        });

        return {
          id: `kf-shiver-${Date.now()}-${idx}`,
          name: j.name,
          durationMs: j.duration,
          state: frameState,
        };
      });
    },
  },
  {
    id: 'spin-360',
    name: '360° Spin Turn',
    category: 'special',
    description: '3D horizontal turntable spin cycle showcasing front, sides, and back.',
    icon: '🔄',
    fps: 8,
    generate: (baseState) => {
      // Facial categories to hide on back view and perspective-shift on turn views
      const faceCategories = new Set([
        'eyes',
        'iris',
        'eyebrows',
        'nose',
        'mouth',
        'blush',
        'face_paint',
        'freckles',
      ]);

      const steps = [
        {
          name: '0° Front View',
          duration: 160,
          bodyScaleX: 1.0,
          bodyX: 0,
          faceScaleX: 1.0,
          faceX: 0,
          showFace: true,
        },
        {
          name: '45° Turn Right',
          duration: 130,
          bodyScaleX: 0.72,
          bodyX: -6,
          faceScaleX: 0.60,
          faceX: -16,
          showFace: true,
        },
        {
          name: '90° Side Profile',
          duration: 110,
          bodyScaleX: 0.20,
          bodyX: -10,
          faceScaleX: 0.05,
          faceX: -20,
          showFace: true,
        },
        {
          name: '135° Back Right',
          duration: 130,
          bodyScaleX: -0.72,
          bodyX: -6,
          faceScaleX: 0,
          faceX: 0,
          showFace: false,
        },
        {
          name: '180° Full Back',
          duration: 170,
          bodyScaleX: -1.0,
          bodyX: 0,
          faceScaleX: 0,
          faceX: 0,
          showFace: false,
        },
        {
          name: '225° Back Left',
          duration: 130,
          bodyScaleX: -0.72,
          bodyX: 6,
          faceScaleX: 0,
          faceX: 0,
          showFace: false,
        },
        {
          name: '270° Side Profile L',
          duration: 110,
          bodyScaleX: 0.20,
          bodyX: 10,
          faceScaleX: 0.05,
          faceX: 20,
          showFace: true,
        },
        {
          name: '315° Turn Left',
          duration: 130,
          bodyScaleX: 0.72,
          bodyX: 6,
          faceScaleX: 0.60,
          faceX: 16,
          showFace: true,
        },
      ];

      return steps.map((step, idx) => {
        const frameState: CharacterState = JSON.parse(JSON.stringify(baseState));
        Object.keys(frameState.selections).forEach(catId => {
          if (catId === 'background') return;
          const sel = frameState.selections[catId];
          if (!sel) return;

          const isFace = faceCategories.has(catId);
          const currentScaleX = sel.transform.scaleX ?? sel.transform.scale ?? 1;
          const currentScaleY = sel.transform.scaleY ?? sel.transform.scale ?? 1;
          const currentX = sel.transform.x || 0;
          const currentY = sel.transform.y || 0;

          if (isFace) {
            if (!step.showFace) {
              // Hide facial features when showing the rear of the head
              sel.transform = {
                ...sel.transform,
                scaleX: 0.0001,
                scaleY: 0.0001,
                y: currentY - 9999,
              };
            } else {
              sel.transform = {
                ...sel.transform,
                scaleX: currentScaleX * step.faceScaleX,
                scaleY: currentScaleY,
                x: currentX + step.faceX,
                y: currentY,
              };
            }
          } else {
            // Body, hair, clothes, wings, accessories
            sel.transform = {
              ...sel.transform,
              scaleX: currentScaleX * step.bodyScaleX,
              scaleY: currentScaleY,
              x: currentX + step.bodyX,
              y: currentY,
            };
          }
        });

        return {
          id: `kf-spin-${Date.now()}-${idx}`,
          name: step.name,
          durationMs: step.duration,
          state: frameState,
        };
      });
    },
  },
  {
    id: 'spin-somersault-360',
    name: '360° Barrel Roll',
    category: 'special',
    description: 'Full 360° circular cartwheel somersault around the avatar center.',
    icon: '🤸',
    fps: 8,
    generate: (baseState) => {
      const angles = [
        { rot: 0, name: '0° Upright', duration: 130 },
        { rot: 45, name: '45° Spin', duration: 130 },
        { rot: 90, name: '90° Sideways', duration: 130 },
        { rot: 135, name: '135° Inverted', duration: 130 },
        { rot: 180, name: '180° Upside Down', duration: 130 },
        { rot: 225, name: '225° Inverted', duration: 130 },
        { rot: 270, name: '270° Sideways', duration: 130 },
        { rot: 315, name: '315° Recovery', duration: 130 },
      ];

      return angles.map((step, idx) => {
        const frameState: CharacterState = JSON.parse(JSON.stringify(baseState));
        Object.keys(frameState.selections).forEach(catId => {
          if (catId !== 'background') {
            const sel = frameState.selections[catId];
            if (sel) {
              sel.transform = {
                ...sel.transform,
                rotation: ((sel.transform.rotation || 0) + step.rot) % 360,
                pivotX: 0,
                pivotY: 0,
              };
            }
          }
        });

        return {
          id: `kf-roll-${Date.now()}-${idx}`,
          name: step.name,
          durationMs: step.duration,
          state: frameState,
        };
      });
    },
  },
  {
    id: 'look-around-glance',
    name: 'Look Around & Glance',
    category: 'idle',
    description: 'Natural eye and head scanning from left to right.',
    icon: '👀',
    fps: 8,
    generate: (baseState) => {
      const glances = [
        { eyeX: 0, headX: 0, headRot: 0, duration: 250, name: 'Center Forward' },
        { eyeX: 6, headX: 3, headRot: 2, duration: 300, name: 'Glance Right' },
        { eyeX: 0, headX: 0, headRot: 0, duration: 200, name: 'Return Center' },
        { eyeX: -6, headX: -3, headRot: -2, duration: 300, name: 'Glance Left' },
        { eyeX: 0, headX: 0, headRot: 0, duration: 250, name: 'Settle Center' },
      ];

      return glances.map((g, idx) => {
        const frameState: CharacterState = JSON.parse(JSON.stringify(baseState));
        ['eyes', 'iris'].forEach(catId => {
          if (frameState.selections[catId]) {
            const sel = frameState.selections[catId];
            sel.transform = {
              ...sel.transform,
              x: sel.transform.x + g.eyeX,
            };
          }
        });

        ['hair_front', 'eyebrows', 'nose', 'mouth', 'accessories'].forEach(catId => {
          if (frameState.selections[catId]) {
            const sel = frameState.selections[catId];
            sel.transform = {
              ...sel.transform,
              x: sel.transform.x + g.headX,
              rotation: sel.transform.rotation + g.headRot,
            };
          }
        });

        return {
          id: `kf-glance-${Date.now()}-${idx}`,
          name: g.name,
          durationMs: g.duration,
          state: frameState,
        };
      });
    },
  },
];
