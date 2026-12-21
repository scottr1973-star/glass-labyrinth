/**
 * Complete 19-Character MCE V5 Cast Registry for Glass Labyrinth
 * Every character references its real LOD0 rigged GLB and 4 real split WAV voice clips.
 */

export const PLAYER_SPEC = {
  id: 'GL_CREATURE_001_GLIM_V5',
  name: 'Glim',
  role: 'Prism-Fox Gecko (Protagonist)',
  glb: `${import.meta.env.BASE_URL}assets/characters/GL_CREATURE_001_GLIM_V5_FORM2.glb`,
  scale: 1.0,
  voices: {
    greeting: `${import.meta.env.BASE_URL}assets/voices/gl05_glim_01_greeting.wav`,
    hint: `${import.meta.env.BASE_URL}assets/voices/gl05_glim_02_hint.wav`,
    discovery: `${import.meta.env.BASE_URL}assets/voices/gl05_glim_03_discovery.wav`,
    banter: `${import.meta.env.BASE_URL}assets/voices/gl05_glim_04_banter.wav`
  }
};

export const COMPANION_SPEC = {
  id: 'GL_CHAR_003_PIP_V5',
  name: 'Pip',
  role: 'Prism Sprite Companion',
  glb: `${import.meta.env.BASE_URL}assets/characters/GL_CHAR_003_PIP_V5_LOD0.glb`,
  scale: 0.55,
  voices: {
    greeting: `${import.meta.env.BASE_URL}assets/voices/gl03_pip_01_greeting.wav`,
    hint: `${import.meta.env.BASE_URL}assets/voices/gl03_pip_02_hint.wav`,
    discovery: `${import.meta.env.BASE_URL}assets/voices/gl03_pip_03_discovery.wav`,
    banter: `${import.meta.env.BASE_URL}assets/voices/gl03_pip_04_banter.wav`
  }
};

export const NPC_CAST = [
  // --- GRAND ATRIUM HUB ---
  {
    id: 'GL_CHAR_001_LYRA_V5',
    name: 'Lyra',
    role: 'Grand Atrium Guide',
    wing: 'atrium',
    position: [-5.5, 0, -5.5],
    rotationY: 0.7,
    scale: 1.0,
    glb: `${import.meta.env.BASE_URL}assets/characters/GL_CHAR_001_LYRA_V5_LOD0.glb`,
    voices: {
      greeting: `${import.meta.env.BASE_URL}assets/voices/gl01_lyra_01_greeting.wav`,
      hint: `${import.meta.env.BASE_URL}assets/voices/gl01_lyra_02_hint.wav`,
      discovery: `${import.meta.env.BASE_URL}assets/voices/gl01_lyra_03_discovery.wav`,
      banter: `${import.meta.env.BASE_URL}assets/voices/gl01_lyra_04_banter.wav`
    },
    lines: {
      greeting: 'Welcome back to the Grand Atrium, Glim! The Shattered Grand Prism needs three Solar Prism Keys to shine across all six wings again.',
      hint: 'Check the North Prism Gallery for the Sunbeam Lens puzzle, the East Gallery for Gravity-Walk pads, and the West Geode Hall for the Acoustic Chimes.',
      discovery: 'You can feel the crystal floor humming brighter already—every key you return wakes up another layer of the Labyrinth!',
      banter: 'Pip has been spinning circles around the brass astrolabe all morning waiting for you.'
    }
  },
  {
    id: 'GL_CHAR_002_ORION_V5',
    name: 'Orion',
    role: 'Clockwork Architect',
    wing: 'atrium',
    position: [6.2, 0, -5.0],
    rotationY: -0.8,
    scale: 1.02,
    glb: `${import.meta.env.BASE_URL}assets/characters/GL_CHAR_002_ORION_V5_LOD0.glb`,
    voices: {
      greeting: `${import.meta.env.BASE_URL}assets/voices/gl02_orion_01_greeting.wav`,
      hint: `${import.meta.env.BASE_URL}assets/voices/gl02_orion_02_hint.wav`,
      discovery: `${import.meta.env.BASE_URL}assets/voices/gl02_orion_03_discovery.wav`,
      banter: `${import.meta.env.BASE_URL}assets/voices/gl02_orion_04_banter.wav`
    },
    lines: {
      greeting: 'Ah, Glim! Notice how the brass mullions align with the compass floor? Every staircase here obeys Escher geometry, not ordinary gravity.',
      hint: 'Press 1, 2, or 3 anytime to shift the Labyrinth between Sunlit, Golden Sunset, and Moonlit Starlight—it reveals hidden reflections!',
      discovery: 'Magnificent craftsmanship! The astrolabe gears are synchronizing with your Solar Prism Keys.',
      banter: 'No combat needed here—just sharp eyes, good timing, and a willingness to walk on the ceiling.'
    }
  },
  {
    id: 'GL_CREATURE_012_PRISM_PEACOCK_V5',
    name: 'Aurelia',
    role: 'Prism Peacock Curator',
    wing: 'atrium',
    position: [9.0, 0, 5.5],
    rotationY: -2.2,
    scale: 1.05,
    glb: `${import.meta.env.BASE_URL}assets/characters/GL_CREATURE_012_PRISM_PEACOCK_V5_LOD0.glb`,
    voices: {
      greeting: `${import.meta.env.BASE_URL}assets/voices/gl16_aurelia_01_greeting.wav`,
      hint: `${import.meta.env.BASE_URL}assets/voices/gl16_aurelia_02_hint.wav`,
      discovery: `${import.meta.env.BASE_URL}assets/voices/gl16_aurelia_03_discovery.wav`,
      banter: `${import.meta.env.BASE_URL}assets/voices/gl16_aurelia_04_banter.wav`
    },
    lines: {
      greeting: 'Darling Glim, do step into the sunlight! My tail feathers refract seven wavelengths and not a single smudge.',
      hint: 'Collect Radiant Shards scattered across all six wings—each one amplifies the cathedral bloom.',
      discovery: 'Splendid! The stained-glass rose window is practically singing.',
      banter: 'If you visit Sora and Oolong in the Botanical Tea House, you can even tune your own prism aura.'
    }
  },
  {
    id: 'GL_CREATURE_007_PRISM_SNAIL_V5',
    name: 'Barnaby',
    role: 'Prism-Shell Archivist',
    wing: 'atrium',
    position: [-9.2, 0, 6.0],
    rotationY: 2.1,
    scale: 0.95,
    glb: `${import.meta.env.BASE_URL}assets/characters/GL_CREATURE_007_PRISM_SNAIL_V5_LOD0.glb`,
    voices: {
      greeting: `${import.meta.env.BASE_URL}assets/voices/gl11_barnaby_01_greeting.wav`,
      hint: `${import.meta.env.BASE_URL}assets/voices/gl11_barnaby_02_hint.wav`,
      discovery: `${import.meta.env.BASE_URL}assets/voices/gl11_barnaby_03_discovery.wav`,
      banter: `${import.meta.env.BASE_URL}assets/voices/gl11_barnaby_04_banter.wav`
    },
    lines: {
      greeting: 'Take your time, Glim… rushing through a glass palace means missing the rainbow caustics on the tiles.',
      hint: 'Press M whenever you want to glide straight to another wing via the Fast-Travel Compass.',
      discovery: 'I have logged your latest shard discovery in my spiral shell.',
      banter: 'Slow and luminous wins the labyrinth.'
    }
  },
  {
    id: 'GL_CREATURE_014_COMPASS_OCTOPUS_V5',
    name: 'Captain Octavius',
    role: 'Brass-Compass Navigator',
    wing: 'atrium',
    position: [0.0, 0, 10.5],
    rotationY: 3.14,
    scale: 1.05,
    glb: `${import.meta.env.BASE_URL}assets/characters/GL_CREATURE_014_COMPASS_OCTOPUS_V5_LOD0.glb`,
    voices: {
      greeting: `${import.meta.env.BASE_URL}assets/voices/gl18_octavius_01_greeting.wav`,
      hint: `${import.meta.env.BASE_URL}assets/voices/gl18_octavius_02_hint.wav`,
      discovery: `${import.meta.env.BASE_URL}assets/voices/gl18_octavius_03_discovery.wav`,
      banter: `${import.meta.env.BASE_URL}assets/voices/gl18_octavius_04_banter.wav`
    },
    lines: {
      greeting: 'Ahoy, Glim! Eight arms and eight brass compasses, and every needle points straight to adventure!',
      hint: 'North leads to the Prism Light-Beam Gallery, East to the Gravity-Walk Gallery, West to the Acoustic Chime Hall, South-West to the Tea House, and South-East to the Clockwork Observatory.',
      discovery: 'Chart updated! That Solar Prism Key shines brighter than a lighthouse lens.',
      banter: 'Steady footing on the glass bridges, matey!'
    }
  },

  // --- PRISM LIGHT-BEAM GALLERY (NORTH WING) ---
  {
    id: 'GL_CREATURE_002_BALTHAZAR_V5',
    name: 'Balthazar',
    role: 'Clockwork Lens Keeper',
    wing: 'prism',
    position: [-5.5, 0, -34.0],
    rotationY: 1.1,
    scale: 1.08,
    glb: `${import.meta.env.BASE_URL}assets/characters/GL_CREATURE_002_BALTHAZAR_V5_LOD0.glb`,
    voices: {
      greeting: `${import.meta.env.BASE_URL}assets/voices/gl06_balthazar_01_greeting.wav`,
      hint: `${import.meta.env.BASE_URL}assets/voices/gl06_balthazar_02_hint.wav`,
      discovery: `${import.meta.env.BASE_URL}assets/voices/gl06_balthazar_03_discovery.wav`,
      banter: `${import.meta.env.BASE_URL}assets/voices/gl06_balthazar_04_banter.wav`
    },
    lines: {
      greeting: 'Greetings, young Prism-Fox! The Sunbeam Focusing Lenses in this gallery have drifted out of alignment.',
      hint: 'Walk up to each of the 3 brass Sunbeam Lens pedestals and press E to align them until all three beams lock onto the Crystal Receiver!',
      discovery: 'Bravo! A flawless golden refraction—Solar Prism Key #1 is yours!',
      banter: 'Optics and patience unlock every mirror door in this wing.'
    }
  },
  {
    id: 'GL_CREATURE_005_VEXEL_V5',
    name: 'Vexel',
    role: 'Trickster Kaleidoscope Jester',
    wing: 'prism',
    position: [6.0, 0, -40.5],
    rotationY: -1.4,
    scale: 1.0,
    glb: `${import.meta.env.BASE_URL}assets/characters/GL_CREATURE_005_VEXEL_V5_LOD0.glb`,
    voices: {
      greeting: `${import.meta.env.BASE_URL}assets/voices/gl09_vexel_01_greeting.wav`,
      hint: `${import.meta.env.BASE_URL}assets/voices/gl09_vexel_02_hint.wav`,
      discovery: `${import.meta.env.BASE_URL}assets/voices/gl09_vexel_03_discovery.wav`,
      banter: `${import.meta.env.BASE_URL}assets/voices/gl09_vexel_04_banter.wav`
    },
    lines: {
      greeting: 'Hehe! Looking for straight lines in a hall of mirrors, Glim? Where is the fun in that?',
      hint: 'Watch the color of each lens ring—when it turns radiant cyan-gold, that relay is locked in!',
      discovery: 'Okay, okay, you out-refracted me! Take your shiny key!',
      banter: 'Try catching the Kaleidoscope Butterflies fluttering near the arches.'
    }
  },
  {
    id: 'GL_CREATURE_008_ORIGAMI_CRANE_V5',
    name: 'Kiri',
    role: 'Origami Glass-Crane',
    wing: 'prism',
    position: [0.0, 0, -47.0],
    rotationY: 0.0,
    scale: 1.0,
    glb: `${import.meta.env.BASE_URL}assets/characters/GL_CREATURE_008_ORIGAMI_CRANE_V5_LOD0.glb`,
    voices: {
      greeting: `${import.meta.env.BASE_URL}assets/voices/gl12_kiri_01_greeting.wav`,
      hint: `${import.meta.env.BASE_URL}assets/voices/gl12_kiri_02_hint.wav`,
      discovery: `${import.meta.env.BASE_URL}assets/voices/gl12_kiri_03_discovery.wav`,
      banter: `${import.meta.env.BASE_URL}assets/voices/gl12_kiri_04_banter.wav`
    },
    lines: {
      greeting: 'Folded light travels faster than wind, Glim. Welcome to the North Rose Arch.',
      hint: 'Once all three lenses lock, the Solar Prism Key materializes right beside the receiver altar.',
      discovery: 'The paper-thin beams sang in harmony!',
      banter: 'Every crease in stained glass tells a story.'
    }
  },

  // --- ESCHER GRAVITY-WALK GALLERY (EAST WING) ---
  {
    id: 'GL_CREATURE_004_TUMBLE_V5',
    name: 'Tumble',
    role: 'Upside-Down Acrobat',
    wing: 'gravity',
    position: [36.0, 0, -4.5],
    rotationY: -1.1,
    scale: 0.98,
    glb: `${import.meta.env.BASE_URL}assets/characters/GL_CREATURE_004_TUMBLE_V5_LOD0.glb`,
    voices: {
      greeting: `${import.meta.env.BASE_URL}assets/voices/gl08_tumble_01_greeting.wav`,
      hint: `${import.meta.env.BASE_URL}assets/voices/gl08_tumble_02_hint.wav`,
      discovery: `${import.meta.env.BASE_URL}assets/voices/gl08_tumble_03_discovery.wav`,
      banter: `${import.meta.env.BASE_URL}assets/voices/gl08_tumble_04_banter.wav`
    },
    lines: {
      greeting: 'Whoa—hi Glim! Is the floor down there or up there today? Either way, my boots stick!',
      hint: 'Step onto the glowing purple Gravity-Flip Charm pads and press E to flip your gravity onto the glass walls and ceiling—reach the Sky Altar for Solar Prism Key #2!',
      discovery: 'WOOHOO! Ceiling-walker champion of the Escher Gallery!',
      banter: 'Gravity is merely a polite suggestion in the East Wing.'
    }
  },
  {
    id: 'GL_CREATURE_013_CLOUD_CAT_V5',
    name: 'Nimbus',
    role: 'Sky-Arch Cloud Cat',
    wing: 'gravity',
    position: [46.5, 0, 5.0],
    rotationY: -2.2,
    scale: 1.0,
    glb: `${import.meta.env.BASE_URL}assets/characters/GL_CREATURE_013_CLOUD_CAT_V5_LOD0.glb`,
    voices: {
      greeting: `${import.meta.env.BASE_URL}assets/voices/gl17_nimbus_01_greeting.wav`,
      hint: `${import.meta.env.BASE_URL}assets/voices/gl17_nimbus_02_hint.wav`,
      discovery: `${import.meta.env.BASE_URL}assets/voices/gl17_nimbus_03_discovery.wav`,
      banter: `${import.meta.env.BASE_URL}assets/voices/gl17_nimbus_04_banter.wav`
    },
    lines: {
      greeting: 'Purrrr… floating upside-down is the absolute finest way to nap, Glim.',
      hint: 'Activate all three Gravity-Flip Pads in this gallery—or climb the Escher staircases—to unlock the floating Solar Prism Key!',
      discovery: 'Magnificent leap! Not a single whisker out of place.',
      banter: 'Cats always land on whichever surface they decide is the floor.'
    }
  },
  {
    id: 'GL_CREATURE_006_SOLARIS_JELLY_V5',
    name: 'Lumina-Drift',
    role: 'Solaris Sky-Jellyfish',
    wing: 'gravity',
    position: [42.0, 2.2, -9.0],
    rotationY: -0.5,
    scale: 1.0,
    glb: `${import.meta.env.BASE_URL}assets/characters/GL_CREATURE_006_SOLARIS_JELLY_V5_LOD0.glb`,
    voices: {
      greeting: `${import.meta.env.BASE_URL}assets/voices/gl10_jelly_01_greeting.wav`,
      hint: `${import.meta.env.BASE_URL}assets/voices/gl10_jelly_02_hint.wav`,
      discovery: `${import.meta.env.BASE_URL}assets/voices/gl10_jelly_03_discovery.wav`,
      banter: `${import.meta.env.BASE_URL}assets/voices/gl10_jelly_04_banter.wav`
    },
    lines: {
      greeting: 'Drift gently through the prism currents, little gecko…',
      hint: 'Touch each glowing Gravity-Flip Charm pad to bend the room around you.',
      discovery: 'Your aura ripples like sunlight through deep ocean glass.',
      banter: 'Up and down are twin reflections of the same dream.'
    }
  },

  // --- ACOUSTIC CHIME HALL & GEODE CAVERN (WEST WING) ---
  {
    id: 'GL_CREATURE_009_CHIME_GOLEM_V5',
    name: 'Clink',
    role: 'Crystal Chime Golem',
    wing: 'chime',
    position: [-36.0, 0, -5.0],
    rotationY: 1.2,
    scale: 1.12,
    glb: `${import.meta.env.BASE_URL}assets/characters/GL_CREATURE_009_CHIME_GOLEM_V5_LOD0.glb`,
    voices: {
      greeting: `${import.meta.env.BASE_URL}assets/voices/gl13_clink_01_greeting.wav`,
      hint: `${import.meta.env.BASE_URL}assets/voices/gl13_clink_02_hint.wav`,
      discovery: `${import.meta.env.BASE_URL}assets/voices/gl13_clink_03_discovery.wav`,
      banter: `${import.meta.env.BASE_URL}assets/voices/gl13_clink_04_banter.wav`
    },
    lines: {
      greeting: 'DING-DONG! Welcome to the Amethyst Geode Hall, Glim! My resonant bells are ready to sing!',
      hint: 'Ring the 4 Echo Chime Bells in ascending harmonic order: C5 (Cyan) → E5 (Emerald) → G5 (Gold) → C6 (Violet) to unlock Solar Prism Key #3!',
      discovery: 'HARMONIC PERFECTION! The amethyst crystals are resonating—take Solar Prism Key #3!',
      banter: 'Every crystal wall here remembers the sweetest melodies.'
    }
  },
  {
    id: 'GL_CREATURE_003_LUMIA_V5',
    name: 'Lumia',
    role: 'Crystal Moth Oracle',
    wing: 'chime',
    position: [-46.5, 0, 5.0],
    rotationY: 2.1,
    scale: 1.0,
    glb: `${import.meta.env.BASE_URL}assets/characters/GL_CREATURE_003_LUMIA_V5_LOD0.glb`,
    voices: {
      greeting: `${import.meta.env.BASE_URL}assets/voices/gl07_lumia_01_greeting.wav`,
      hint: `${import.meta.env.BASE_URL}assets/voices/gl07_lumia_02_hint.wav`,
      discovery: `${import.meta.env.BASE_URL}assets/voices/gl07_lumia_03_discovery.wav`,
      banter: `${import.meta.env.BASE_URL}assets/voices/gl07_lumia_04_banter.wav`
    },
    lines: {
      greeting: 'Hush and listen, Glim… the amethyst cavern hums in C Major.',
      hint: 'Start with Bell 1 (C5) on the left and chime upward to Bell 4 (C6) on the right.',
      discovery: 'A pure crystalline chord! The entire Labyrinth heard that note.',
      banter: 'Sound and light are sisters inside the Glass Labyrinth.'
    }
  },

  // --- BOTANICAL GLASSHOUSE & TEA HOUSE OF LANTERNS (SOUTH-WEST WING) ---
  {
    id: 'GL_CHAR_004_SORA_V5',
    name: 'Sora',
    role: 'Tea House & Cosmetic Keeper',
    wing: 'teahouse',
    position: [-30.0, 0, 31.0],
    rotationY: 2.4,
    scale: 1.0,
    glb: `${import.meta.env.BASE_URL}assets/characters/GL_CHAR_004_SORA_V5_LOD0.glb`,
    voices: {
      greeting: `${import.meta.env.BASE_URL}assets/voices/gl04_sora_01_greeting.wav`,
      hint: `${import.meta.env.BASE_URL}assets/voices/gl04_sora_02_hint.wav`,
      discovery: `${import.meta.env.BASE_URL}assets/voices/gl04_sora_03_discovery.wav`,
      banter: `${import.meta.env.BASE_URL}assets/voices/gl04_sora_04_banter.wav`
    },
    lines: {
      greeting: 'Warm lantern tea awaits you, Glim! Rest your paws in our Botanical Glasshouse.',
      hint: 'Press M to open the Tea House Cosmetic Aura bar and customize your glowing prism trail anytime!',
      discovery: 'Look how the amber shoji lanterns glow against your Radiant Shards!',
      banter: 'Oolong brewed a fresh pot of starlight jasmine just for your visit.'
    }
  },
  {
    id: 'GL_CREATURE_011_TEAPOT_TURTLE_V5',
    name: 'Oolong',
    role: 'Porcelain Teapot Turtle',
    wing: 'teahouse',
    position: [-37.0, 0, 35.5],
    rotationY: 1.6,
    scale: 1.02,
    glb: `${import.meta.env.BASE_URL}assets/characters/GL_CREATURE_011_TEAPOT_TURTLE_V5_LOD0.glb`,
    voices: {
      greeting: `${import.meta.env.BASE_URL}assets/voices/gl15_oolong_01_greeting.wav`,
      hint: `${import.meta.env.BASE_URL}assets/voices/gl15_oolong_02_hint.wav`,
      discovery: `${import.meta.env.BASE_URL}assets/voices/gl15_oolong_03_discovery.wav`,
      banter: `${import.meta.env.BASE_URL}assets/voices/gl15_oolong_04_banter.wav`
    },
    lines: {
      greeting: 'Steeping to perfection! Would you care for a cup of prism-blossom oolong, Glim?',
      hint: 'Check behind the cedar pavilion and near the mirror pond for hidden Radiant Shards and Butterflies.',
      discovery: 'My lid is whistling with joy—what a splendid find!',
      banter: 'A calm adventurer solves every puzzle twice as gracefully.'
    }
  },
  {
    id: 'GL_CREATURE_015_LANTERN_AXOLOTL_V5',
    name: 'Mochi',
    role: 'Bioluminescent Pond Axolotl',
    wing: 'teahouse',
    position: [-27.5, 0, 38.5],
    rotationY: 2.9,
    scale: 0.92,
    glb: `${import.meta.env.BASE_URL}assets/characters/GL_CREATURE_015_LANTERN_AXOLOTL_V5_LOD0.glb`,
    voices: {
      greeting: `${import.meta.env.BASE_URL}assets/voices/gl19_mochi_01_greeting.wav`,
      hint: `${import.meta.env.BASE_URL}assets/voices/gl19_mochi_02_hint.wav`,
      discovery: `${import.meta.env.BASE_URL}assets/voices/gl19_mochi_03_discovery.wav`,
      banter: `${import.meta.env.BASE_URL}assets/voices/gl19_mochi_04_banter.wav`
    },
    lines: {
      greeting: 'Bloop-glow! Hi Glim! My little glass lantern bobbles whenever you walk by!',
      hint: 'The mirror pond reflects the stained-glass sky—try switching to Moonlit mode (key 3) here!',
      discovery: 'Sparkly!! That shard matches my gills!',
      banter: 'Splashy-soft sea-glass moss is the best cushion in the world.'
    }
  },

  // --- CLOCKWORK OBSERVATORY & CRYSTAL SPIRE FINALE (SOUTH-EAST WING) ---
  {
    id: 'GL_CREATURE_010_HOURGLASS_OWL_V5',
    name: 'Chronos-Pip',
    role: 'Hourglass Observatory Guardian',
    wing: 'observatory',
    position: [34.0, 4.0, 29.5],
    rotationY: -2.4,
    scale: 1.06,
    glb: `${import.meta.env.BASE_URL}assets/characters/GL_CREATURE_010_HOURGLASS_OWL_V5_LOD0.glb`,
    voices: {
      greeting: `${import.meta.env.BASE_URL}assets/voices/gl14_chronos_01_greeting.wav`,
      hint: `${import.meta.env.BASE_URL}assets/voices/gl14_chronos_02_hint.wav`,
      discovery: `${import.meta.env.BASE_URL}assets/voices/gl14_chronos_03_discovery.wav`,
      banter: `${import.meta.env.BASE_URL}assets/voices/gl14_chronos_04_banter.wav`
    },
    lines: {
      greeting: 'Hoo-tick-tock… welcome to the Starlit Observatory, Glim. Here rests the Grand Compass Star.',
      hint: 'Bring all 3 Solar Prism Keys (from the Prism Gallery, Gravity Gallery, and Chime Hall) to the Grand Compass Altar and press E to awaken the Aurora Finale!',
      discovery: 'THE SANDS OF LIGHT FLOW FREE! You have restored the entire Glass Labyrinth!',
      banter: 'Time sparkles gently beneath this celestial dome.'
    }
  }
];

// GL-D04: Crystal adventure companions
NPC_CAST.push(...[
  {
    "id": "kylie_kangaroo",
    "name": "Kylie",
    "role": "Kylie the Kangaroo",
    "wing": "atrium",
    "position": [
      4,
      0,
      8
    ],
    "rotationY": 0.8,
    "scale": 1.0,
    "glb": "./assets/grandkids/models/kylie_reference_r06.glb",
    "fallbackGlb": "./assets/grandkids/models/kylie_kangaroo_lod0.glb",
    "power": "superJump",
    "voices": {
      "greeting": "./assets/grandkids/audio/voices/kylie_kangaroo_greet.mp3",
      "hint": "./assets/grandkids/audio/voices/kylie_kangaroo_power.mp3",
      "banter": "./assets/grandkids/audio/voices/kylie_kangaroo_power.mp3",
      "discovery": "./assets/grandkids/audio/voices/kylie_kangaroo_celebrate.mp3"
    },
    "lines": {
      "greeting": "Hi! I'm Kylie the Kangaroo! Follow my prism compass and let's bounce right over the Glass Labyrinth!",
      "hint": "Watch this super jump! My crystal boots were made for sky-high leaps!",
      "banter": "Watch this super jump! My crystal boots were made for sky-high leaps!",
      "discovery": "Woohoo! We lit up the prism gate!"
    }
  },
  {
    "id": "jaxsun_rabbit",
    "name": "Jaxsun",
    "role": "Jaxsun the Rabbit",
    "wing": "prism",
    "position": [
      2.4,
      0,
      -33
    ],
    "rotationY": 0,
    "scale": 1.0,
    "glb": "./assets/grandkids/models/jaxsun_rabbit_lod0.glb",
    "power": "prismDash",
    "voices": {
      "greeting": "./assets/grandkids/audio/voices/jaxsun_rabbit_greet.mp3",
      "hint": "./assets/grandkids/audio/voices/jaxsun_rabbit_power.mp3",
      "banter": "./assets/grandkids/audio/voices/jaxsun_rabbit_power.mp3",
      "discovery": "./assets/grandkids/audio/voices/jaxsun_rabbit_celebrate.mp3"
    },
    "lines": {
      "greeting": "Hey there! I'm Jaxsun the Rabbit! Grab your lantern and try to keep up through the crystal halls!",
      "hint": "Prism dash ready! Nothing outruns emerald crystal speed!",
      "banter": "Prism dash ready! Nothing outruns emerald crystal speed!",
      "discovery": "Awesome! That mirror beam hit dead center!"
    }
  },
  {
    "id": "grace_lynn_goose",
    "name": "Grace Lynn",
    "role": "Grace Lynn the Goose",
    "wing": "gravity",
    "position": [
      33.5,
      0,
      -2.5
    ],
    "rotationY": -1.3,
    "scale": 1.0,
    "glb": "./assets/grandkids/models/grace_lynn_goose_lod0.glb",
    "power": "featherfall",
    "voices": {
      "greeting": "./assets/grandkids/audio/voices/grace_lynn_goose_greet.mp3",
      "hint": "./assets/grandkids/audio/voices/grace_lynn_goose_power.mp3",
      "banter": "./assets/grandkids/audio/voices/grace_lynn_goose_power.mp3",
      "discovery": "./assets/grandkids/audio/voices/grace_lynn_goose_celebrate.mp3"
    },
    "lines": {
      "greeting": "Hello friend! I'm Grace Lynn the Goose! Look how my stained-glass feathers sparkle in the sunbeams!",
      "hint": "Let's glide gently over the butterfly garden together!",
      "banter": "Let's glide gently over the butterfly garden together!",
      "discovery": "Yay! Look at all those rainbow lights dancing!"
    }
  },
  {
    "id": "hazel_hedgehog",
    "name": "Hazel",
    "role": "Hazel the Hedgehog",
    "wing": "chime",
    "position": [
      -34,
      0,
      2
    ],
    "rotationY": 1.3,
    "scale": 1.0,
    "glb": "./assets/grandkids/models/hazel_hedgehog_lod0.glb",
    "power": "superJump",
    "voices": {
      "greeting": "./assets/grandkids/audio/voices/hazel_hedgehog_greet.mp3",
      "hint": "./assets/grandkids/audio/voices/hazel_hedgehog_power.mp3",
      "banter": "./assets/grandkids/audio/voices/hazel_hedgehog_power.mp3",
      "discovery": "./assets/grandkids/audio/voices/hazel_hedgehog_celebrate.mp3"
    },
    "lines": {
      "greeting": "Hi! I'm Hazel the Hedgehog! Don't worry, my crystal spikes are super shiny and only tickle a little!",
      "hint": "Ooh, look at that glowing flower! Let's go see what's behind the glass arch!",
      "banter": "Ooh, look at that glowing flower! Let's go see what's behind the glass arch!",
      "discovery": "Hooray! My rainbow quills are glowing!"
    }
  },
  {
    "id": "skyler_swan",
    "name": "Skyler",
    "role": "Skyler the Swan",
    "wing": "observatory",
    "position": [
      29,
      4,
      30
    ],
    "rotationY": -2.3,
    "scale": 1.0,
    "glb": "./assets/grandkids/models/skyler_swan_lod0.glb",
    "power": "featherfall",
    "voices": {
      "greeting": "./assets/grandkids/audio/voices/skyler_swan_greet.mp3",
      "hint": "./assets/grandkids/audio/voices/skyler_swan_power.mp3",
      "banter": "./assets/grandkids/audio/voices/skyler_swan_power.mp3",
      "discovery": "./assets/grandkids/audio/voices/skyler_swan_celebrate.mp3"
    },
    "lines": {
      "greeting": "Hi! I'm Skyler the Swan! Look at my sparkly crystal crown and my shiny swan wings!",
      "hint": "Let's twirl through the starry glass garden!",
      "banter": "Let's twirl through the starry glass garden!",
      "discovery": "Yay! Look at all the pretty sparkles!"
    }
  },
  {
    "id": "everly_emu",
    "name": "Everly",
    "role": "Everly the Emu",
    "wing": "garden",
    "position": [
      -15,
      -6,
      18
    ],
    "rotationY": 0.5,
    "scale": 1.0,
    "glb": "./assets/grandkids/models/everly_emu_lod0.glb",
    "power": "superJump",
    "voices": {
      "greeting": "./assets/grandkids/audio/voices/everly_emu_greet.mp3",
      "hint": "./assets/grandkids/audio/voices/everly_emu_power.mp3",
      "banter": "./assets/grandkids/audio/voices/everly_emu_power.mp3",
      "discovery": "./assets/grandkids/audio/voices/everly_emu_celebrate.mp3"
    },
    "lines": {
      "greeting": "Hi! I'm Everly! Look at my sparkly feathers! Bounce, bounce, bounce!",
      "hint": "Ooh! Pretty butterflies! Come play with me!",
      "banter": "Ooh! Pretty butterflies! Come play with me!",
      "discovery": "Yay! Rainbow!"
    }
  }
]);
