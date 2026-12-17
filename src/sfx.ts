// Written by scripts/sfx.mjs get: the sounds in public/sfx (never committed). Credits: node scripts/sfx.mjs credits
export const sfx = {
  'mixkit-2070': { src: 'sfx/mixkit-2070.wav', leadMs: 1 }, // impact: Light impact on the ground
  'kenney-interface-bong_001': { src: 'sfx/kenney-interface-bong_001.ogg', leadMs: 0 }, // click.soft: Interface Sounds: bong 001
  'kenney-interface-tick_001': { src: 'sfx/kenney-interface-tick_001.ogg', leadMs: 0 }, // tick: Interface Sounds: tick 001
  'kenney-interface-click_001': { src: 'sfx/kenney-interface-click_001.ogg', leadMs: 0 }, // click.soft: Interface Sounds: click 001
  'mixkit-1049': { src: 'sfx/mixkit-1049.wav', leadMs: 8 }, // tick: Retract clock mechanism
} as const;
