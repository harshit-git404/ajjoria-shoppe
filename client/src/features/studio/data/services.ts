import { family, feet, floorOptions, group, metalOptions, moodGroup, number, swatches } from './options';
import type { StudioConfig, StudioService } from './types';

const wallColours = () => family('colour');

const wallPanelling: StudioService = {
  slug: 'wall-panelling',
  name: 'Wall panelling',
  short: 'Fluted, slatted, moulded or stone, sized to your wall.',
  headline: 'One wall changes the whole room.',
  intro: 'Set your wall size, choose a profile and a material, and see it lit by day or by evening.',
  groups: [
    group('profile', 'Panel design', 'card', [
      { id: 'fluted', label: 'Fluted', note: 'Soft rounded ribs' },
      { id: 'slats', label: 'Slats', note: 'Crisp battens, dark gaps' },
      { id: 'moulding', label: 'Classic moulding', note: 'Framed panels' },
      { id: 'faceted', label: '3D facets', note: 'Sculpted, catches light' },
      { id: 'grooved', label: 'Grooved slab', note: 'Flat with fine lines' },
      { id: 'slab', label: 'Seamless slab', note: 'Large sheets, slim joints' },
    ]),
    group('material', 'Material', 'card', [
      { id: 'veneer', label: 'Wood veneer', note: 'Real wood face, dry rooms' },
      { id: 'wpc', label: 'WPC', note: 'Wood look, handles moisture' },
      { id: 'mdf', label: 'Painted MDF', note: 'Any colour, dry rooms' },
      { id: 'pvc', label: 'PVC marble sheet', note: 'Stone look, waterproof' },
      { id: 'stone', label: 'Natural stone', note: 'Heavy, needs sealing' },
    ]),
    group('finish', 'Finish and colour', 'swatch', ({ material }) =>
      material === 'mdf'
        ? family('colour')
        : material === 'pvc'
          ? swatches('statuario', 'verde', 'nero', 'travertine')
          : material === 'stone'
            ? family('stone')
            : family('wood'),
    ),
    group('coverage', 'Coverage', 'pill', [
      { id: 'full', label: 'Full wall' },
      { id: 'feature', label: 'Centre feature' },
    ]),
    group('light', 'Built-in light', 'pill', [
      { id: 'none', label: 'None' },
      { id: 'halo', label: 'Halo edge' },
      { id: 'lines', label: 'Light lines' },
    ]),
    group('wall', 'Surrounding wall colour', 'swatch', wallColours),
    group('room', 'Room', 'pill', [
      { id: 'living', label: 'TV wall' },
      { id: 'bedroom', label: 'Bed wall' },
      { id: 'entry', label: 'Entryway' },
    ]),
    group('width', 'Wall width', 'size', feet(8, 18)),
    group('height', 'Wall height', 'size', feet(8, 12)),
    moodGroup,
  ],
  looks: [
    { id: 'walnut-evening', name: 'Walnut flutes, evening', config: { profile: 'fluted', material: 'veneer', finish: 'walnut', coverage: 'full', light: 'halo', wall: 'ivory', room: 'living', width: '14', height: '9', mood: 'evening' } },
    { id: 'verde-slab', name: 'Verde stone feature', config: { profile: 'slab', material: 'stone', finish: 'verde', coverage: 'feature', light: 'halo', wall: 'ivory', room: 'living', width: '14', height: '10', mood: 'day' } },
    { id: 'forest-moulding', name: 'Forest moulding', config: { profile: 'moulding', material: 'mdf', finish: 'forest', coverage: 'full', light: 'none', wall: 'ivory', room: 'bedroom', width: '13', height: '9', mood: 'day' } },
    { id: 'oak-slats', name: 'Oak slat entry', config: { profile: 'slats', material: 'wpc', finish: 'oak', coverage: 'full', light: 'lines', wall: 'ivory', room: 'entry', width: '10', height: '9', mood: 'evening' } },
    { id: 'sand-facets', name: 'Sand facets', config: { profile: 'faceted', material: 'mdf', finish: 'sand', coverage: 'feature', light: 'halo', wall: 'ivory', room: 'bedroom', width: '14', height: '9', mood: 'evening' } },
  ],
  measure: (config) => {
    const width = Number(config.width) * (config.coverage === 'feature' ? 0.56 : 1);
    return [
      { label: 'Wall', value: `${config.width} × ${config.height} ft` },
      { label: 'Panel area', value: `${number(width * Number(config.height))} sq ft` },
    ];
  },
  advice: ({ material, room }) => {
    if (material === 'mdf' || material === 'veneer') {
      return 'Keep this one to dry walls. If the wall has damp or backs onto a bathroom, choose WPC or PVC.';
    }
    if (material === 'stone' && room === 'bedroom') {
      return 'Natural stone is heavy. Ask us whether your wall can carry it before you decide.';
    }
    return null;
  },
  materials: {
    title: 'Which panel material suits your wall?',
    rows: [
      { name: 'Wood veneer', bestFor: 'Living rooms and bedrooms that want real grain', care: 'Dry cloth, no harsh cleaners', watchOut: 'Not for damp walls' },
      { name: 'WPC', bestFor: 'Fluted and slatted walls, humid homes', care: 'Damp cloth', watchOut: 'Printed grain, not real wood' },
      { name: 'Painted MDF', bestFor: 'Classic mouldings in an exact colour', care: 'Damp cloth, can be repainted', watchOut: 'Swells if it gets wet' },
      { name: 'PVC marble sheet', bestFor: 'Stone look on a lower budget, wet areas', care: 'Wipe clean', watchOut: 'Scratches; the pattern is printed' },
      { name: 'Natural stone', bestFor: 'One statement wall', care: 'Seal it periodically', watchOut: 'Weight and fixing cost' },
    ],
  },
  includes: ['Free home visit and wall measurement', 'Material samples at your home', 'Wiring for lights and TV', 'Panel making and installation'],
};


const modularKitchen: StudioService = {
  slug: 'modular-kitchen',
  name: 'Modular kitchen',
  short: 'Five layouts, every shutter, counter and splashback.',
  headline: 'Build the kitchen before we build the kitchen.',
  intro: 'Start with the layout that fits your room, then mix shutters, counters and tiles until it feels like yours.',
  groups: [
    group('layout', 'Layout', 'card', [
      { id: 'straight', label: 'Straight', note: 'One wall, compact flats' },
      { id: 'l', label: 'L-shape', note: 'Suits most homes' },
      { id: 'u', label: 'U-shape', note: 'Most storage' },
      { id: 'parallel', label: 'Parallel', note: 'Two facing counters' },
      { id: 'island', label: 'Island', note: 'Open plan, needs space' },
    ]),
    group('shutter', 'Shutter type', 'card', [
      { id: 'laminate', label: 'Laminate', note: 'Hard-wearing, best value' },
      { id: 'acrylic', label: 'Acrylic', note: 'Mirror-like gloss' },
      { id: 'pu', label: 'PU paint', note: 'Smooth, rich colour' },
      { id: 'shaker', label: 'Shaker PU', note: 'Framed, classic' },
    ]),
    group('base', 'Lower cabinets', 'swatch', ({ shutter }) => (shutter === 'laminate' ? family('colour', 'wood') : family('colour'))),
    group('upper', 'Upper cabinets', 'swatch', ({ shutter }) => (shutter === 'laminate' ? family('colour', 'wood') : family('colour'))),
    group('counter', 'Countertop', 'swatch', family('stone')),
    group('splash', 'Splashback', 'card', [
      { id: 'slab', label: 'Matching slab', note: 'Fewest joints to clean' },
      { id: 'metro', label: 'Metro tile', note: 'Classic brick bond' },
      { id: 'stacked', label: 'Stacked tile', note: 'Slim vertical lines' },
      { id: 'square', label: 'Handmade square', note: 'Uneven, warm glaze' },
    ]),
    group('tile', 'Tile colour', 'swatch', swatches('ivory', 'sage', 'forest', 'clay', 'ink', 'sand'), ({ splash }) => splash === 'slab'),
    group('handle', 'Handles', 'pill', [
      { id: 'none', label: 'Handleless' },
      { id: 'brass', label: 'Brass bar' },
      { id: 'black', label: 'Black bar' },
    ]),
    group('floor', 'Floor', 'swatch', floorOptions),
    group('width', 'Main wall', 'size', feet(9, 16)),
    moodGroup,
  ],
  looks: [
    { id: 'forest-island', name: 'Forest and brass island', config: { layout: 'island', shutter: 'pu', base: 'forest', upper: 'ivory', counter: 'statuario', splash: 'slab', tile: 'ivory', handle: 'brass', floor: 'oak-herringbone', width: '14', mood: 'day' } },
    { id: 'sage-shaker', name: 'Sage shaker L', config: { layout: 'l', shutter: 'shaker', base: 'sage', upper: 'ivory', counter: 'terrazzo', splash: 'metro', tile: 'ivory', handle: 'brass', floor: 'oak-plank', width: '12', mood: 'day' } },
    { id: 'walnut-nero', name: 'Walnut and nero', config: { layout: 'u', shutter: 'laminate', base: 'walnut', upper: 'greige', counter: 'nero', splash: 'slab', tile: 'ivory', handle: 'none', floor: 'travertine-slab', width: '13', mood: 'evening' } },
    { id: 'terracotta', name: 'Terracotta gloss', config: { layout: 'straight', shutter: 'acrylic', base: 'clay', upper: 'ivory', counter: 'travertine', splash: 'square', tile: 'ivory', handle: 'none', floor: 'terrazzo-slab', width: '11', mood: 'day' } },
    { id: 'ink-parallel', name: 'Ink parallel', config: { layout: 'parallel', shutter: 'pu', base: 'ink', upper: 'ivory', counter: 'statuario', splash: 'stacked', tile: 'sand', handle: 'brass', floor: 'oak-herringbone', width: '11', mood: 'evening' } },
  ],
  measure: (config) => {
    const width = Number(config.width);
    const running: Record<string, number> = { straight: width, l: width + 7, u: width + 14, parallel: 20, island: width + 7 };
    return [
      { label: 'Main wall', value: `${width} ft` },
      { label: 'Counter length', value: `about ${number(running[config.layout] ?? width)} ft` },
    ];
  },
  advice: ({ counter, layout, shutter, width }) => {
    if (layout === 'island' && Number(width) < 12) {
      return 'An island needs clear walking space on every side. Under 12 ft wide, an L-shape usually works better.';
    }
    if (counter === 'statuario' || counter === 'travertine') {
      return 'Haldi and lemon mark natural marble. For everyday Indian cooking, ask us for quartz in this look.';
    }
    if (shutter === 'acrylic') {
      return 'Gloss shows fingerprints. Many homes use it on upper cabinets and laminate below.';
    }
    return null;
  },
  materials: {
    title: 'Laminate, acrylic or PU?',
    rows: [
      { name: 'Laminate', bestFor: 'Busy kitchens and tighter budgets', care: 'Damp cloth', watchOut: 'Less depth than acrylic or PU' },
      { name: 'Acrylic', bestFor: 'High-gloss, light-reflecting kitchens', care: 'Soft cloth only', watchOut: 'Fingerprints and fine scratches' },
      { name: 'PU paint', bestFor: 'Deep, seamless colour and shaker frames', care: 'Soft cloth, mild soap', watchOut: 'Costs more; chips need repainting' },
    ],
  },
  includes: ['Free home visit and kitchen measurement', 'Storage planned around how you cook', 'Cabinets, counters and appliance fitting', 'Splashback, lighting and handover'],
};

const falseCeiling: StudioService = {
  slug: 'false-ceiling',
  name: 'False ceiling',
  short: 'Coves, coffers, rafters and the light inside them.',
  headline: 'Look up. That’s where the mood is made.',
  intro: 'Choose a ceiling shape, then tune the hidden light, spots and centrepiece. Drag the room to look around.',
  groups: [
    group('design', 'Ceiling design', 'card', [
      { id: 'cove', label: 'Tray with cove', note: 'Hidden light, raised centre' },
      { id: 'island', label: 'Floating island', note: 'Glowing dropped panel' },
      { id: 'coffered', label: 'Coffered grid', note: 'Deep classic squares' },
      { id: 'rafters', label: 'Wooden rafters', note: 'Warm timber lines' },
      { id: 'rings', label: 'Curved rings', note: 'Soft layered circles' },
      { id: 'plain', label: 'Clean flat', note: 'Best for low rooms' },
    ]),
    group('material', 'Material', 'card', [
      { id: 'gypsum', label: 'Gypsum board', note: 'Fast, flat, less dust' },
      { id: 'pop', label: 'POP', note: 'Best for curves and detail' },
      { id: 'pvc', label: 'PVC', note: 'For steam and damp' },
    ]),
    group('accent', 'Accent finish', 'swatch', [...family('wood'), ...swatches('ivory', 'forest', 'charcoal', 'brass')]),
    group('glow', 'Hidden light', 'pill', [
      { id: 'warm', label: 'Warm' },
      { id: 'neutral', label: 'Neutral' },
      { id: 'off', label: 'Off' },
    ]),
    group('fixture', 'Centrepiece', 'pill', [
      { id: 'none', label: 'None' },
      { id: 'chandelier', label: 'Chandelier' },
      { id: 'fan', label: 'Ceiling fan' },
    ]),
    group('spots', 'Spotlights', 'pill', [
      { id: 'yes', label: 'With spots' },
      { id: 'no', label: 'Without' },
    ]),
    group('wall', 'Wall colour', 'swatch', wallColours),
    group('width', 'Room width', 'size', feet(10, 18)),
    group('length', 'Room length', 'size', feet(10, 20)),
    group('height', 'Floor to slab height', 'size', feet(8, 12)),
    moodGroup,
  ],
  looks: [
    { id: 'cove-warm', name: 'Warm cove tray', config: { design: 'cove', material: 'gypsum', accent: 'ivory', glow: 'warm', fixture: 'chandelier', spots: 'yes', wall: 'sand', width: '14', length: '16', height: '10', mood: 'evening' } },
    { id: 'teak-rafters', name: 'Teak rafters', config: { design: 'rafters', material: 'gypsum', accent: 'teak', glow: 'warm', fixture: 'fan', spots: 'yes', wall: 'ivory', width: '14', length: '16', height: '10', mood: 'day' } },
    { id: 'floating-walnut', name: 'Floating walnut', config: { design: 'island', material: 'gypsum', accent: 'walnut', glow: 'warm', fixture: 'none', spots: 'yes', wall: 'greige', width: '15', length: '16', height: '10', mood: 'evening' } },
    { id: 'coffer-forest', name: 'Coffered forest', config: { design: 'coffered', material: 'pop', accent: 'forest', glow: 'warm', fixture: 'chandelier', spots: 'no', wall: 'ivory', width: '16', length: '17', height: '11', mood: 'day' } },
    { id: 'soft-rings', name: 'Soft rings', config: { design: 'rings', material: 'pop', accent: 'brass', glow: 'warm', fixture: 'chandelier', spots: 'yes', wall: 'sage', width: '15', length: '16', height: '10', mood: 'evening' } },
  ],
  measure: (config) => [
    { label: 'Room', value: `${config.width} × ${config.length} ft` },
    { label: 'Ceiling area', value: `${number(Number(config.width) * Number(config.length))} sq ft` },
  ],
  advice: ({ design, height, material }) => {
    if (Number(height) < 9 && design !== 'plain') {
      return 'Layered ceilings feel low in rooms under 9 ft. Clean flat with spots keeps your headroom.';
    }
    if (design === 'rings' && material === 'gypsum') {
      return 'Curves are easier to shape in POP than in gypsum board.';
    }
    if (material === 'pop') {
      return 'POP is wet work and needs drying time, so plan it before painting and furniture.';
    }
    return null;
  },
  materials: {
    title: 'Gypsum, POP or PVC?',
    rows: [
      { name: 'Gypsum board', bestFor: 'Flat and stepped ceilings, quick installs', care: 'Repaint when needed', watchOut: 'Leaks from above damage it' },
      { name: 'POP', bestFor: 'Curves, cornices and fine detail', care: 'Repaint when needed', watchOut: 'Messier and slower to dry' },
      { name: 'PVC', bestFor: 'Bathrooms, balconies and kitchens', care: 'Wipe clean', watchOut: 'Visible joints, less premium look' },
    ],
  },
  includes: ['Free home visit and ceiling height check', 'Lighting and wiring plan', 'Framing, boarding and finishing', 'Paint-ready handover with lights fitted'],
};

const wardrobes: StudioService = {
  slug: 'wardrobes',
  name: 'Wardrobes',
  short: 'Hinged, sliding or glass, and planned inside too.',
  headline: 'Beautiful closed. Better open.',
  intro: 'Design the shutters, then open the doors to see the storage and lighting behind them.',
  groups: [
    group('type', 'Door type', 'card', [
      { id: 'hinged', label: 'Hinged', note: 'Full view inside' },
      { id: 'sliding', label: 'Sliding', note: 'No swing space needed' },
      { id: 'glass', label: 'Fluted glass', note: 'Framed, softly see-through' },
    ]),
    group('doors', 'Doors', 'pill', [
      { id: 'closed', label: 'Closed' },
      { id: 'open', label: 'Open' },
    ]),
    group('front', 'Shutter finish', 'swatch', family('wood', 'colour'), ({ type }) => type === 'glass'),
    group('style', 'Shutter style', 'pill', [
      { id: 'flat', label: 'Flat' },
      { id: 'fluted', label: 'Fluted' },
      { id: 'mirror', label: 'Centre mirror' },
    ], ({ type }) => type === 'glass'),
    group('inside', 'Inside finish', 'swatch', swatches('oak', 'ash', 'walnut', 'greige', 'ivory')),
    group('metal', 'Handles and frames', 'swatch', metalOptions),
    group('loft', 'Loft storage', 'pill', [
      { id: 'yes', label: 'With loft' },
      { id: 'no', label: 'Without' },
    ]),
    group('wall', 'Wall colour', 'swatch', wallColours),
    group('width', 'Wardrobe width', 'size', feet(5, 12)),
    moodGroup,
  ],
  looks: [
    { id: 'glass-brass', name: 'Fluted glass and brass', config: { type: 'glass', doors: 'closed', front: 'walnut', style: 'flat', inside: 'walnut', metal: 'brass', loft: 'no', wall: 'greige', width: '9', mood: 'evening' } },
    { id: 'oak-open', name: 'Oak, doors open', config: { type: 'hinged', doors: 'open', front: 'oak', style: 'flat', inside: 'ash', metal: 'black', loft: 'yes', wall: 'ivory', width: '8', mood: 'day' } },
    { id: 'forest-fluted', name: 'Forest fluted', config: { type: 'hinged', doors: 'closed', front: 'forest', style: 'fluted', inside: 'oak', metal: 'brass', loft: 'yes', wall: 'sand', width: '9', mood: 'day' } },
    { id: 'mirror-slide', name: 'Sliding with mirror', config: { type: 'sliding', doors: 'closed', front: 'greige', style: 'mirror', inside: 'oak', metal: 'steel', loft: 'yes', wall: 'ivory', width: '9', mood: 'day' } },
  ],
  measure: (config) => [
    { label: 'Width', value: `${config.width} ft` },
    { label: 'Front area', value: `${number(Number(config.width) * (config.loft === 'yes' ? 8.9 : 7.2))} sq ft` },
  ],
  advice: ({ type, width }) => {
    if (type === 'sliding' && Number(width) < 6) {
      return 'Sliding doors only open half at a time. Under 6 ft, hinged doors give you better access.';
    }
    if (type === 'glass') {
      return 'Fluted glass blurs what’s inside but doesn’t hide it. Plan a closed section for the everyday mess.';
    }
    if (type === 'hinged') {
      return 'Hinged doors need about 2 ft of clear floor in front. Tight next to the bed? Choose sliding.';
    }
    return null;
  },
  materials: {
    title: 'Which doors fit your room?',
    rows: [
      { name: 'Hinged', bestFor: 'Bedrooms with space in front', care: 'Hinges can be adjusted', watchOut: 'Needs swing space' },
      { name: 'Sliding', bestFor: 'Narrow rooms and wide wardrobes', care: 'Keep the track dust-free', watchOut: 'Only half opens at once' },
      { name: 'Fluted glass', bestFor: 'Dressing areas and lit displays', care: 'Glass cleaner', watchOut: 'Contents stay partly visible' },
    ],
  },
  includes: ['Free home visit and a count of what you store', 'Shelf, drawer and hanging plan', 'Carcass, shutters and soft-close fittings', 'Sensor lighting and installation'],
};

const interiorDesign: StudioService = {
  slug: 'interior-design',
  name: 'Interior design',
  short: 'The full room: walls, floor, furniture and light together.',
  headline: 'See the whole room before you spend on any of it.',
  intro: 'Pick a style to start, then change any part. Every choice is shown together, in the same light.',
  groups: [
    group('feature', 'Feature wall', 'card', [
      { id: 'plain', label: 'Paint and art', note: 'Simple, easy to change' },
      { id: 'moulding', label: 'Classic moulding', note: 'Elegant frames' },
      { id: 'fluted', label: 'Fluted wood', note: 'Warm texture' },
      { id: 'stone', label: 'Stone slab', note: 'Bold statement' },
    ]),
    group('wood', 'Wood tone', 'swatch', family('wood')),
    group('stone', 'Stone', 'swatch', family('stone')),
    group('wall', 'Wall colour', 'swatch', wallColours),
    group('floor', 'Floor', 'swatch', floorOptions),
    group('sofa', 'Sofa fabric', 'swatch', family('colour')),
    group('accent', 'Accent colour', 'swatch', family('colour')),
    group('curtain', 'Curtains', 'swatch', family('colour')),
    group('metal', 'Metal', 'swatch', metalOptions),
    group('ceiling', 'Ceiling', 'pill', [
      { id: 'plain', label: 'Flat' },
      { id: 'cove', label: 'Cove light' },
      { id: 'rafters', label: 'Rafters' },
    ]),
    moodGroup,
  ],
  looks: [
    { id: 'ajjoria', name: 'Ajjoria signature', config: { feature: 'fluted', wood: 'walnut', stone: 'statuario', wall: 'ivory', floor: 'oak-herringbone', sofa: 'forest', accent: 'mustard', curtain: 'sand', metal: 'brass', ceiling: 'cove', mood: 'day' } },
    { id: 'japandi', name: 'Japandi calm', config: { feature: 'plain', wood: 'oak', stone: 'travertine', wall: 'sand', floor: 'oak-plank', sofa: 'ivory', accent: 'charcoal', curtain: 'ivory', metal: 'black', ceiling: 'rafters', mood: 'day' } },
    { id: 'modern-indian', name: 'Modern Indian', config: { feature: 'moulding', wood: 'teak', stone: 'travertine', wall: 'clay', floor: 'terrazzo-slab', sofa: 'ivory', accent: 'mustard', curtain: 'mustard', metal: 'brass', ceiling: 'plain', mood: 'day' } },
    { id: 'evening-stone', name: 'Evening stone', config: { feature: 'stone', wood: 'smoked', stone: 'nero', wall: 'greige', floor: 'smoked-plank', sofa: 'greige', accent: 'clay', curtain: 'charcoal', metal: 'brass', ceiling: 'cove', mood: 'evening' } },
    { id: 'classic-sage', name: 'Classic sage', config: { feature: 'moulding', wood: 'ash', stone: 'statuario', wall: 'sage', floor: 'oak-herringbone', sofa: 'ivory', accent: 'forest', curtain: 'ivory', metal: 'brass', ceiling: 'cove', mood: 'day' } },
  ],
  advice: ({ floor, mood, wall }) => {
    if (['forest', 'ink', 'charcoal'].includes(wall) && mood === 'day') {
      return 'Dark walls need layered light. Switch to Evening to check the room still feels warm.';
    }
    if (floor?.includes('slab')) {
      return 'Stone floors stay cool in summer and feel cold in a Dehradun winter. A large rug fixes that.';
    }
    return null;
  },
  materials: {
    title: 'Where to spend, where to save',
    rows: [
      { name: 'Floor', bestFor: 'Spend: hardest thing to change later', care: 'Depends on material', watchOut: 'Decide before furniture and doors' },
      { name: 'Sofa', bestFor: 'Spend: used every day', care: 'Removable covers help', watchOut: 'Measure your lift and doorway' },
      { name: 'Wall colour', bestFor: 'Save: cheap to repaint', care: 'Washable paint', watchOut: 'Test a patch in your own light' },
      { name: 'Accents', bestFor: 'Save: swap with the season', care: 'Easy', watchOut: 'Two accent colours are enough' },
    ],
  },
  includes: ['Free home visit and room measurements', 'Layout, mood and material plan', '3D views of your actual rooms', 'One person to call from first visit to final styling'],
};

const homeDecor: StudioService = {
  slug: 'home-decor',
  name: 'Home décor',
  short: 'Mirrors, lamps, rugs, art and curtains that belong together.',
  headline: 'The last ten percent makes it home.',
  intro: 'Style one corner piece by piece. No building work, no dust, just the right objects in the right place.',
  groups: [
    group('hero', 'Above the console', 'card', [
      { id: 'round', label: 'Round mirror', note: 'Opens up small rooms' },
      { id: 'arch', label: 'Arched mirror', note: 'Tall and elegant' },
      { id: 'pair', label: 'Pair of prints', note: 'Colour and character' },
    ]),
    group('console', 'Console', 'swatch', family('wood', 'colour')),
    group('wall', 'Wall colour', 'swatch', wallColours),
    group('metal', 'Metal', 'swatch', metalOptions),
    group('lamp', 'Lighting', 'pill', [
      { id: 'table', label: 'Table lamp' },
      { id: 'pendant', label: 'Pendant' },
      { id: 'floor', label: 'Floor lamp' },
    ]),
    group('vase', 'Ceramics', 'swatch', swatches('ivory', 'forest', 'clay', 'ink', 'charcoal', 'mustard')),
    group('rug', 'Rug colour', 'swatch', family('colour')),
    group('pattern', 'Rug pattern', 'pill', [
      { id: 'border', label: 'Border' },
      { id: 'arches', label: 'Arches' },
      { id: 'lines', label: 'Waves' },
    ]),
    group('curtain', 'Curtains', 'swatch', family('colour')),
    group('chair', 'Accent chair', 'swatch', family('colour')),
    group('floor', 'Floor', 'swatch', floorOptions),
    moodGroup,
  ],
  looks: [
    { id: 'quiet-ivory', name: 'Quiet ivory', config: { hero: 'round', console: 'walnut', wall: 'sand', metal: 'brass', lamp: 'table', vase: 'ivory', rug: 'ivory', pattern: 'border', curtain: 'ivory', chair: 'forest', floor: 'oak-herringbone', mood: 'day' } },
    { id: 'forest-evening', name: 'Forest evening', config: { hero: 'arch', console: 'oak', wall: 'forest', metal: 'brass', lamp: 'table', vase: 'clay', rug: 'sand', pattern: 'arches', curtain: 'sand', chair: 'mustard', floor: 'walnut-herringbone', mood: 'evening' } },
    { id: 'gallery', name: 'Gallery corner', config: { hero: 'pair', console: 'ivory', wall: 'ivory', metal: 'black', lamp: 'floor', vase: 'charcoal', rug: 'clay', pattern: 'lines', curtain: 'greige', chair: 'ivory', floor: 'terrazzo-slab', mood: 'day' } },
    { id: 'sage-pendant', name: 'Sage and pendant', config: { hero: 'round', console: 'ash', wall: 'sage', metal: 'black', lamp: 'pendant', vase: 'ivory', rug: 'ivory', pattern: 'lines', curtain: 'ivory', chair: 'clay', floor: 'oak-plank', mood: 'day' } },
  ],
  materials: {
    title: 'Rules that rarely fail',
    rows: [
      { name: 'Mirror', bestFor: 'About two-thirds of the console width', care: 'Glass cleaner', watchOut: 'Check what it will reflect' },
      { name: 'Rug', bestFor: 'Front legs of the seating on the rug', care: 'Vacuum, rotate yearly', watchOut: 'Too small is the usual mistake' },
      { name: 'Curtains', bestFor: 'Hung high and wide of the window', care: 'Gentle wash', watchOut: 'They should just touch the floor' },
      { name: 'Lighting', bestFor: 'Three sources per room, warm bulbs', care: 'Dust the shades', watchOut: 'One bright ceiling light flattens a room' },
    ],
  },
  includes: ['Free styling visit', 'Shopping list matched to your budget', 'Sourcing, delivery and placement', 'Custom curtains, rugs and cushions'],
};

const gifting: StudioService = {
  slug: 'gifting',
  name: 'Gifting',
  short: 'Housewarming, festive and corporate gifts, boxed your way.',
  headline: 'A gift that looks chosen, not ordered.',
  intro: 'Design the box, ribbon and contents here, or start from one of our ready collections below.',
  groups: [
    group('contents', 'Inside the box', 'card', [
      { id: 'home', label: 'New home', note: 'Vase, candle and brass bowl' },
      { id: 'tea', label: 'Tea ritual', note: 'Two cups, tin and linen' },
      { id: 'desk', label: 'Desk set', note: 'Notebook, pen and tray' },
    ]),
    group('lid', 'Lid', 'pill', [
      { id: 'open', label: 'Open' },
      { id: 'closed', label: 'Closed' },
    ]),
    group('box', 'Box finish', 'swatch', family('colour', 'wood')),
    group('ribbon', 'Ribbon', 'swatch', [...swatches('brass'), ...family('colour')]),
    group('filler', 'Lining', 'swatch', swatches('ivory', 'sand', 'sage', 'clay', 'charcoal')),
    group('object', 'Object colour', 'swatch', swatches('ivory', 'forest', 'clay', 'ink', 'mustard', 'sage')),
    moodGroup,
  ],
  looks: [
    { id: 'forest-home', name: 'Forest housewarming', config: { contents: 'home', lid: 'open', box: 'forest', ribbon: 'brass', filler: 'ivory', object: 'ivory', mood: 'day' } },
    { id: 'clay-tea', name: 'Terracotta tea', config: { contents: 'tea', lid: 'open', box: 'clay', ribbon: 'ivory', filler: 'sand', object: 'ivory', mood: 'day' } },
    { id: 'walnut-desk', name: 'Walnut desk set', config: { contents: 'desk', lid: 'open', box: 'walnut', ribbon: 'forest', filler: 'ivory', object: 'forest', mood: 'evening' } },
    { id: 'ivory-closed', name: 'Ivory and gold', config: { contents: 'home', lid: 'closed', box: 'ivory', ribbon: 'brass', filler: 'ivory', object: 'forest', mood: 'day' } },
  ],
  advice: ({ box }) =>
    ['oak', 'teak', 'walnut', 'smoked', 'ash'].includes(box)
      ? 'Wooden boxes get kept and reused, but they add weight. Ask us about delivery before choosing one.'
      : null,
  materials: {
    title: 'Choosing the box',
    rows: [
      { name: 'Rigid paper box', bestFor: 'Larger quantities and any brand colour', care: 'Keep dry', watchOut: 'Corners dent in rough transit' },
      { name: 'Wooden box', bestFor: 'Senior clients, weddings, keepsakes', care: 'Dry cloth', watchOut: 'Heavier and slower to make' },
    ],
  },
  includes: ['Help choosing contents for your budget', 'Name cards and personal notes', 'Packing by hand', 'Delivery in Dehradun'],
};

export const services: StudioService[] = [interiorDesign, modularKitchen, wallPanelling, falseCeiling, wardrobes, homeDecor, gifting];

export const getService = (slug: string) => services.find((service) => service.slug === slug);

/** Keeps only valid choices and fills the gaps, so an old or hand-edited link can never break the 3D scene. */
export function normalizeConfig(service: StudioService, input: StudioConfig): StudioConfig {
  const defaults = service.looks[0].config;
  const config: StudioConfig = { ...defaults };

  for (const group of service.groups) {
    const options = group.options(config);
    const allowed = (value: string | undefined) => options.some((option) => option.id === value);
    config[group.id] = allowed(input[group.id]) ? input[group.id] : allowed(defaults[group.id]) ? defaults[group.id] : options[0].id;
  }

  return config;
}

export function describeConfig(service: StudioService, config: StudioConfig) {
  return service.groups
    .filter((group) => group.id !== 'mood' && group.id !== 'doors' && !group.hidden?.(config))
    .map((group) => ({
      label: group.label,
      value: group.options(config).find((option) => option.id === config[group.id])?.label ?? config[group.id],
    }));
}

export const lookImage = (service: StudioService, lookId: string) => `${import.meta.env.BASE_URL}looks/${service.slug}-${lookId}.webp`;
