// ─────────────────────────────────────────────────────────────────────────────
// playerAvatarCatalog.js — pack-agnostic player creator schema.
//
// The UI and save format use Zaylins-owned ids. Imported packs only supply the
// meshes/textures behind those ids, so a later Genies/full-pack migration does
// not require rebuilding the wardrobe or invalidating saved outfits.
// ─────────────────────────────────────────────────────────────────────────────
import { JEWELRY, HAIR_GLTF, HAIR_COLORS, HAIRSTYLES } from '../avatar.js';
import { PLAYER_SKIN_TONES } from './skinPalette.js';

export const PLAYER_MODEL_URL = './assets/models/characters/player/sunbox-male-free.glb';
export const PLAYER_TEXTURE_ROOT = './assets/models/characters/player/sunbox-male-free/textures/';

const item = (id, name, extra = {}) => Object.freeze({ id, name, owned: !extra.retail, ...extra });
const variant = (id, name, path, swatch = null) => Object.freeze({
  id, name, path: PLAYER_TEXTURE_ROOT + path, swatch,
});

export const ORIGINAL_HEADWEAR=Object.freeze([
 ['kippah','Kippah'],['turban','Turban'],['patka','Patka'],['hijab','Hijab'],
 ['headscarf','Headscarf'],['headwrap','Headwrap'],['bucket-hat','Bucket Hat'],['wide-brim-hat','Wide-Brim Hat'],
].map(([id,name])=>Object.freeze({id,name,source:'original-headwear'})));
const headwearColors=()=>Object.freeze([
 {id:'black',name:'Black',swatch:'#222329'}, {id:'navy',name:'Navy',swatch:'#283d62'},
 {id:'cream',name:'Cream',swatch:'#e7dfca'}, {id:'sage',name:'Sage',swatch:'#7d967e'},
 {id:'burgundy',name:'Burgundy',swatch:'#73364b'}, {id:'white',name:'White',swatch:'#f3f0e8'},
].map(Object.freeze));
export const ORIGINAL_HAIR_IDS=Object.freeze(HAIRSTYLES.filter(h=>!HAIR_GLTF[h.id]).map(h=>h.id));
// Keep the IDs for migration and the art lab, not the live selectable catalog.
export const QUARANTINED_HAIR_IDS=Object.freeze(ORIGINAL_HAIR_IDS.filter(id=>id!=='lineup'));
export const QUARANTINED_HEADWEAR_IDS=Object.freeze(ORIGINAL_HEADWEAR.map(h=>h.id));
const retailVariant=(id,name,path,swatch,price)=>Object.freeze({...variant(id,name,path,swatch),tint:swatch,price,retail:true});
const tailoredVariant=(id,name,swatch,price)=>Object.freeze({id,name,swatch,price,retail:true,source:'original-skinned-mesh'});
const coordinated=(id,name,swatch,price,accent,collection,print=null)=>Object.freeze({
 ...tailoredVariant(id,name,swatch,price),accent,collection, ...(print?{print}:{}),
});
export const WARDROBE_PALETTES=Object.freeze([
 ['electric','Electric Pop','#ff36b5','#dfff39','bolt'],
 ['ocean','Ocean Rush','#287bdc','#66e2d0','wave'],
 ['sunset','Sunset Club','#ff7046','#ffd17a','sun'],
 ['varsity','Varsity','#a82c43','#f2e8d6','orbit'],
 ['forest','Forest Trail','#345e48','#c08a4a','mountain'],
 ['midnight','Midnight','#293f66','#abb3c0','orbit'],
 ['rose','Rose Quartz','#bc8290','#e2d8cb','sun'],
 ['mono','Monochrome','#252629','#eae9e3','bolt'],
 ['lavender','Lavender Haze','#9c83d5','#f2d8e9','orbit'],
 ['citrus','Citrus','#f8a52c','#347d60','mountain'],
].map(([id,name,primary,accent,print])=>Object.freeze({id,name,primary,accent,print})));
const pairVariants=(name,price)=>WARDROBE_PALETTES.map(p=>coordinated('palette-'+p.id,name+' · '+p.name,p.primary,price,p.accent,p.id));
const solidVariants=(name,price)=>WARDROBE_PALETTES.flatMap(p=>[
 coordinated('palette-'+p.id+'-primary',name+' · '+p.name+' / Primary',p.primary,price,null,p.id),
 coordinated('palette-'+p.id+'-accent',name+' · '+p.name+' / Accent',p.accent,price,null,p.id),
]);
const legacyMatchingSolids=(name,price)=>[
 coordinated('match-f0f0f0','White', '#f0f0f0', price,null,'legacy-match'),
 coordinated('match-151515','Black', '#151515', price,null,'legacy-match'),
 coordinated('match-d85f93','Pink', '#d85f93', price,null,'legacy-match'),
 coordinated('match-416fc1','Blue', '#416fc1', price,null,'legacy-match'),
 coordinated('match-b43a40','Red Court Kicks', '#b43a40', price,null,'legacy-match'),
 coordinated('match-ba9061','Tan Court Kicks', '#ba9061', price,null,'legacy-match'),
 coordinated('match-ededed','White', '#ededed', price,null,'legacy-match'),
 coordinated('match-327a94','Ocean Slides', '#327a94', price,null,'legacy-match'),
 coordinated('match-241e1b','Black Dress Shoes', '#241e1b', price,null,'legacy-match'),
 coordinated('match-563b2a','Brown Dress Shoes', '#563b2a', price,null,'legacy-match'),
 coordinated('match-c08a4a','Wheat Nubuck', '#c08a4a', price,null,'legacy-match'),
 coordinated('match-292a29','Black', '#292a29', price,null,'legacy-match'),
 coordinated('match-60402d','Dark Brown', '#60402d', price,null,'legacy-match'),
 coordinated('match-6b755c','Olive', '#6b755c', price,null,'legacy-match'),
 coordinated('match-a58d6e','Sand', '#a58d6e', price,null,'legacy-match'),
 coordinated('match-292c31','Black', '#292c31', price,null,'legacy-match'),
 coordinated('match-e5e6e1','White / Slate', '#e5e6e1', price,null,'legacy-match'),
 coordinated('match-ba3d43','Crimson', '#ba3d43', price,null,'legacy-match'),
 coordinated('match-79aa9e','Mint', '#79aa9e', price,null,'legacy-match'),
 coordinated('match-eae9e3','Triple White', '#eae9e3', price,null,'legacy-match'),
 coordinated('match-252629','Onyx', '#252629', price,null,'legacy-match'),
 coordinated('match-cbb697','Cream / Gum', '#cbb697', price,null,'legacy-match'),
 coordinated('match-ad3544','Varsity Red', '#ad3544', price,null,'legacy-match'),
 coordinated('match-272727','Black / Gum', '#272727', price,null,'legacy-match'),
 coordinated('match-dce5e8','Ice / White', '#dce5e8', price,null,'legacy-match'),
 coordinated('match-b83a49','Infrared', '#b83a49', price,null,'legacy-match'),
 coordinated('match-797d85','Wolf Gray', '#797d85', price,null,'legacy-match'),
 coordinated('match-abb3c0','Silver / Slate', '#abb3c0', price,null,'legacy-match'),
 coordinated('match-22252b','Triple Black', '#22252b', price,null,'legacy-match'),
 coordinated('match-3a787a','Deep Teal', '#3a787a', price,null,'legacy-match'),
 coordinated('match-c5bba7','Sandstone', '#c5bba7', price,null,'legacy-match'),
 coordinated('match-416b9c','Ocean Blue', '#416b9c', price,null,'legacy-match'),
 coordinated('match-222329','Onyx', '#222329', price,null,'legacy-match'),
 coordinated('match-27282b','Black', '#27282b', price,null,'legacy-match'),
 coordinated('match-dfd5c4','Canvas Cream', '#dfd5c4', price,null,'legacy-match'),
 coordinated('match-2c3c56','Navy', '#2c3c56', price,null,'legacy-match'),
 coordinated('match-855334','Cognac', '#855334', price,null,'legacy-match'),
 coordinated('match-272322','Black Leather', '#272322', price,null,'legacy-match'),
 coordinated('match-63313a','Oxblood', '#63313a', price,null,'legacy-match'),
 coordinated('match-262526','Black Leather', '#262526', price,null,'legacy-match'),
 coordinated('match-4c3024','Dark Brown', '#4c3024', price,null,'legacy-match'),
 coordinated('match-9b6440','Cognac', '#9b6440', price,null,'legacy-match'),
 coordinated('match-292625','Black', '#292625', price,null,'legacy-match'),
 coordinated('match-79543b','Brown Suede', '#79543b', price,null,'legacy-match'),
 coordinated('match-b89e82','Sand', '#b89e82', price,null,'legacy-match'),
 coordinated('match-252527','Black', '#252527', price,null,'legacy-match'),
 coordinated('match-bc8290','Dusty Rose', '#bc8290', price,null,'legacy-match'),
 coordinated('match-e2d8cb','Cream', '#e2d8cb', price,null,'legacy-match'),
 coordinated('match-e9e6df','White', '#e9e6df', price,null,'legacy-match'),
 coordinated('match-c98f9b','Blush', '#c98f9b', price,null,'legacy-match'),
 coordinated('match-232428','Black', '#232428', price,null,'legacy-match')
].map(v=>Object.freeze({...v,name:name+' · '+v.name}));
const graphicVariants=()=>WARDROBE_PALETTES.flatMap(p=>[
 coordinated('graphic-'+p.id+'-dark','Graphic Tee · '+p.name+' / Dark','#232428',65,p.primary,p.id,p.print),
 coordinated('graphic-'+p.id+'-light','Graphic Tee · '+p.name+' / Light','#f2eee5',65,p.accent,p.id,p.print),
]);

const LEGACY_ASSET_HAIR = Object.freeze(Object.entries(HAIR_GLTF).map(([id, cfg]) => item(id, cfg.name, {
  source: 'legacy-gltf',
  anchor: 'head',
  fitContract: 'canonical-head-v1',
})));

export const PLAYER_AVATAR_CATALOG = Object.freeze({
  source: Object.freeze({
    creator: 'Sunbox Games',
    marketplace: 'CGTrader',
    modelId: '3901952',
    license: 'Royalty Free License (no AI)',
  }),
  bases: Object.freeze([
    item('sunbox-male-free', 'Male Base', { modelUrl: PLAYER_MODEL_URL, status: 'available' }),
    item('female-base', 'Female Base (in development)', { status: 'coming-soon', disabled: true, owned: false }),
  ]),
  skinTones: PLAYER_SKIN_TONES,
  jewelry: JEWELRY,
  hairColors: HAIR_COLORS,
  slots: Object.freeze({
    hair: Object.freeze([
      item('none', 'No Hair'),
      item('crew-cut', 'Crew Cut', { node: 'ZW_Hair_CrewCut', source: 'sunbox' }),
      item('close-crop', 'Close Crop', { node: 'ZW_Hair_CloseCrop', source: 'sunbox' }),
      ...LEGACY_ASSET_HAIR,
      item('lineup','Lineup / Hairline',{source:'native-sculpt',status:'available'}),
      // Unreviewed generated hair remains archived; only fitted native/imported styles ship.
    ]),
    facialHair: Object.freeze([
      item('none', 'Clean Shave'),
      item('beard', 'Full Beard', { node: 'ZW_FacialHair_Beard' }),
      item('goatee', 'Goatee', { node: 'ZW_FacialHair_Goatee' }),
    ]),
    top: Object.freeze([
      item('tshirt', 'T-Shirt', { node: 'ZW_Top_TShirt' }),
      item('hoodie', 'Hoodie', { node: 'ZW_Top_Hoodie' }),
      item('suit-jacket','Tailored Suit Jacket',{source:'original-skinned-mesh',retail:true}),
      item('polo','Classic Polo',{source:'original-skinned-mesh',retail:true}),
      item('oxford-shirt','Oxford Button-Down',{source:'original-skinned-mesh',retail:true}),
      item('fleece-jacket','Trail Fleece',{source:'original-skinned-mesh',retail:true}),
      item('puffer-jacket','Summit Puffer',{source:'original-skinned-mesh',retail:true}),
      item('track-jacket','Sprint Track Jacket',{source:'original-skinned-mesh',retail:true}),
      item('denim-jacket','Denim Jacket',{source:'original-skinned-mesh',retail:true,owned:false}),
      item('bomber-jacket','Varsity Bomber',{source:'original-skinned-mesh',retail:true,owned:false}),
      item('crew-sweater','Crewneck Sweater',{source:'original-skinned-mesh',retail:true,owned:false}),
      item('graphic-tee','Graphic Tee',{source:'original-skinned-mesh',retail:true,owned:false}),
    ]),
    bottom: Object.freeze([
      item('jeans', 'Jeans', { node: 'ZW_Bottom_Jeans' }),
      item('cargo-shorts', 'Cargo Shorts', { node: 'ZW_Bottom_CargoShorts' }),
      item('tailored-slacks','Tailored Slacks',{source:'original-skinned-mesh',retail:true}),
      item('chinos','Tailored Chinos',{source:'original-skinned-mesh',retail:true}),
      item('track-pants','Sprint Track Pants',{source:'original-skinned-mesh',retail:true}),
      item('cargo-pants','Utility Cargo Pants',{source:'original-skinned-mesh',retail:true,owned:false}),
      item('wide-leg','Wide-Leg Trousers',{source:'original-skinned-mesh',retail:true,owned:false}),
    ]),
    shoes: Object.freeze([
      item('basketball', 'Basketball Shoes', { node: 'ZW_Shoes_Basketball' }),
      item('flipflops', 'Flip-Flops', { node: 'ZW_Shoes_FlipFlops' }),
      item('dress-shoes','Dress Shoes',{source:'original-skinned-mesh',retail:true}),
      item('work-boots','Wheat Work Boots',{source:'original-skinned-mesh',retail:true}),
      item('trail-boots','Trail Hiking Boots',{source:'original-skinned-mesh',retail:true}),
      item('runner-shoes','Velocity Runners',{source:'original-skinned-mesh',retail:true}),
      item('court-low','Classic Court Low',{source:'original-skinned-mesh',retail:true,owned:false}),
      item('court-high','Classic Court High',{source:'original-skinned-mesh',retail:true,owned:false}),
      item('air-retro','Airwave Retro 90',{source:'original-skinned-mesh',retail:true,owned:false}),
      item('air-bubble','Airwave Bubble 97',{source:'original-skinned-mesh',retail:true,owned:false}),
      item('air-knit','Airwave Knit 270',{source:'original-skinned-mesh',retail:true,owned:false}),
      item('skate-slipon','Boardwalk Slip-On',{source:'original-skinned-mesh',retail:true,owned:false}),
      item('penny-loafer','Penny Loafers',{source:'original-skinned-mesh',retail:true,owned:false}),
      item('oxford-shoes','Oxford Dress Shoes',{source:'original-skinned-mesh',retail:true,owned:false}),
      item('chelsea-boots','Chelsea Ankle Boots',{source:'original-skinned-mesh',retail:true,owned:false}),
      item('ballet-flats','Ballet Flats',{source:'original-skinned-mesh',retail:true,owned:false}),
      item('platform-sneakers','Platform Sneakers',{source:'original-skinned-mesh',retail:true,owned:false}),
    ]),
    hat: Object.freeze([
      item('none', 'No Hat'),
      item('beanie', 'Beanie', { node: 'ZW_Hat_Beanie' }),
      item('baseball-cap', 'Baseball Cap', { node: 'ZW_Hat_BaseballCap' }),
      // Generated headwear remains archived until individual fit review.
    ]),
    glasses: Object.freeze([
      item('none', 'No Glasses'),
      item('pilot', 'Pilot Glasses', { node: 'ZW_Glasses_Pilot' }),
      item('square', 'Classic Square', { node: 'ZW_Glasses_Square' }),
    ]),
  }),
  variants: Object.freeze({
    eyes: Object.freeze([
      variant('blue01', 'Ice Blue', 'eyes/eyes-blue01.webp', '#75b9ff'),
      variant('blue02', 'Ocean Blue', 'eyes/eyes-blue02.webp', '#3578c9'),
      variant('blue03', 'Deep Blue', 'eyes/eyes-blue03.webp', '#244f9a'),
      variant('brown01', 'Golden Brown', 'eyes/eyes-brown01.webp', '#8b5a2b'),
      variant('brown02', 'Warm Brown', 'eyes/eyes-brown02.webp', '#5d3924'),
      variant('brown03', 'Dark Brown', 'eyes/eyes-brown03.webp', '#342218'),
      variant('brown04', 'Honey Brown', 'eyes/eyes-brown04.webp', '#a66b31'),
      variant('green01', 'Emerald', 'eyes/eyes-green01.webp', '#2f8c5a'),
      variant('green02', 'Olive', 'eyes/eyes-green02.webp', '#6c7c3f'),
      variant('orange', 'Amber', 'eyes/eyes-orange.webp', '#d47b27'),
      variant('pink01', 'Rose', 'eyes/eyes-pink01.webp', '#e06b9f'),
      variant('pink02', 'Hot Pink', 'eyes/eyes-pink02.webp', '#ef3f97'),
      variant('purple01', 'Violet', 'eyes/eyes-purple01.webp', '#7b4ab7'),
      variant('purple02', 'Deep Purple', 'eyes/eyes-purple02.webp', '#4f2a8b'),
      variant('red01', 'Ruby', 'eyes/eyes-red01.webp', '#ba3030'),
      variant('red02', 'Crimson', 'eyes/eyes-red02.webp', '#7e1818'),
      variant('teal01', 'Teal', 'eyes/eyes-teal01.webp', '#2aa5a2'),
    ]),
    eyelashes: Object.freeze([
      variant('01', 'Natural', 'eyelashes/eyelashes-01.webp'),
      variant('02', 'Soft', 'eyelashes/eyelashes-02.webp'),
      variant('03', 'Full', 'eyelashes/eyelashes-03.webp'),
      variant('04', 'Dramatic', 'eyelashes/eyelashes-04.webp'),
    ]),
    hair: Object.freeze([
      variant('natural', 'Natural', 'hair/hair-diffuse.webp', '#20140d'),
      variant('rainbow', 'Rainbow', 'hair/hair-rainbow-diffuse.webp'),
    ]),
    tshirt: Object.freeze([
      variant('white', 'White', 'tshirt/tshirt-white.webp', '#f0f0f0'),
      variant('black', 'Black', 'tshirt/tshirt-black.webp', '#161616'),
      variant('pink', 'Pink', 'tshirt/tshirt-pink.webp', '#db6b9a'),
      variant('logo', 'Graphic Logo', 'tshirt/tshirt-logo.webp'),
      retailVariant('retail-sage','Sage Tee','tshirt/tshirt-white.webp','#789782',35),
      retailVariant('retail-burgundy','Burgundy Tee','tshirt/tshirt-white.webp','#813449',35),
      retailVariant('retail-navy','Navy Tee','tshirt/tshirt-white.webp','#34496a',35),
    ]),
    hoodie: Object.freeze([
      variant('grey', 'Grey', 'hoodie/hoodie-grey.webp', '#77777e'),
      variant('white', 'White', 'hoodie/hoodie-white.webp', '#f0f0f0'),
      retailVariant('retail-forest','Forest Hoodie','hoodie/hoodie-white.webp','#345e48',75),
      retailVariant('retail-plum','Plum Hoodie','hoodie/hoodie-white.webp','#69486d',75),
      retailVariant('retail-sand','Sand Hoodie','hoodie/hoodie-white.webp','#c9b18c',75),
    ]),
    jeans: Object.freeze([
      variant('blue', 'Blue Denim', 'jeans/jeans-blue.webp', '#38527a'),
      variant('black', 'Black Denim', 'jeans/jeans-black.webp', '#202126'),
      variant('pink', 'Pink Denim', 'jeans/jeans-pink.webp', '#b65e82'),
      variant('white', 'White Denim', 'jeans/jeans-white.webp', '#e7e7e7'),
      retailVariant('retail-olive','Olive Denim','jeans/jeans-white.webp','#6e7954',60),
      retailVariant('retail-stone','Stone Denim','jeans/jeans-white.webp','#b6a99b',60),
    ]),
    'cargo-shorts': Object.freeze([
      variant('black', 'Black', 'shorts/cargo-shorts-black.webp', '#202020'),
      variant('blue', 'Blue', 'shorts/cargo-shorts-blue.webp', '#3d5b83'),
      variant('pink', 'Pink', 'shorts/cargo-shorts-pink.webp', '#bf6b8c'),
      variant('white', 'White', 'shorts/cargo-shorts-white.webp', '#ededed'),
      retailVariant('retail-khaki','Khaki Cargo Shorts','shorts/cargo-shorts-white.webp','#bba47c',45),
      retailVariant('retail-teal','Teal Cargo Shorts','shorts/cargo-shorts-white.webp','#367b80',45),
    ]),
    basketball: Object.freeze([
      variant('white', 'White', 'basketball-shoes/basketball-shoes-white.webp', '#f0f0f0'),
      variant('black', 'Black', 'basketball-shoes/basketball-shoes-black.webp', '#151515'),
      variant('pink', 'Pink', 'basketball-shoes/basketball-shoes-pink.webp', '#d85f93'),
      variant('blue', 'Blue', 'basketball-shoes/sneakers-blue.webp', '#416fc1'),
      retailVariant('retail-red','Red Court Kicks','basketball-shoes/basketball-shoes-white.webp','#b43a40',95),
      retailVariant('retail-tan','Tan Court Kicks','basketball-shoes/basketball-shoes-white.webp','#ba9061',95),
    ]),
    flipflops: Object.freeze([
      variant('white', 'White', 'flipflops/flip-flops-white.webp', '#ededed'),
      retailVariant('retail-ocean','Ocean Slides','flipflops/flip-flops-white.webp','#327a94',25),
    ]),
    'suit-jacket':Object.freeze([Object.freeze({...tailoredVariant('strip-gold','Aurora Gold Dinner Jacket','#b58c45',240),town:'casino-strip'}),Object.freeze({...tailoredVariant('strip-plum','Velvet Night Dinner Jacket','#593260',220),town:'casino-strip'}),tailoredVariant('navy','Navy Suit Jacket','#26364b',180),tailoredVariant('charcoal','Charcoal Suit Jacket','#383a40',180)]),
    'tailored-slacks':Object.freeze([Object.freeze({...tailoredVariant('strip-plum','Velvet Night Slacks','#593260',125),town:'casino-strip'}),tailoredVariant('navy','Navy Slacks','#26364b',95),tailoredVariant('charcoal','Charcoal Slacks','#383a40',95)]),
    'dress-shoes':Object.freeze([tailoredVariant('black','Black Dress Shoes','#241e1b',90),tailoredVariant('brown','Brown Dress Shoes','#563b2a',90)]),
    'polo':Object.freeze([tailoredVariant('ivory','Classic Polo · Ivory','#e9e1d2',65),tailoredVariant('navy','Classic Polo · Navy','#26364e',65),tailoredVariant('forest','Classic Polo · Forest','#35594b',65),...solidVariants('Classic Polo',65)]),
    'oxford-shirt':Object.freeze([tailoredVariant('white','Oxford Button-Down · White','#f3f0e9',85),tailoredVariant('sky','Oxford Button-Down · Sky Blue','#a4c1db',85),tailoredVariant('stripe','Oxford Button-Down · Slate','#637f97',85)]),
    'fleece-jacket':Object.freeze([tailoredVariant('stone','Trail Fleece · Stone','#c1b29b',115),tailoredVariant('forest','Trail Fleece · Forest','#345e48',115),tailoredVariant('black','Trail Fleece · Black','#25292d',115)]),
    'puffer-jacket':Object.freeze([tailoredVariant('black','Summit Puffer · Onyx','#23262b',160),tailoredVariant('rust','Summit Puffer · Rust','#ae4b32',160),tailoredVariant('blue','Summit Puffer · Glacier Blue','#397590',160)]),
    'track-jacket':Object.freeze([tailoredVariant('black','Sprint Track Jacket · Black / Ivory','#24262a',105),tailoredVariant('red','Sprint Track Jacket · Crimson','#a02c40',105),tailoredVariant('navy','Sprint Track Jacket · Midnight','#293f66',105),...pairVariants('Sprint Track Jacket',105)]),
    'chinos':Object.freeze([tailoredVariant('khaki','Tailored Chinos · Khaki','#b6a27e',80),tailoredVariant('olive','Tailored Chinos · Olive','#67755c',80),tailoredVariant('navy','Tailored Chinos · Navy','#283b53',80),...solidVariants('Tailored Chinos',80)]),
    'track-pants':Object.freeze([tailoredVariant('black','Sprint Track Pants · Black','#24262a',75),tailoredVariant('navy','Sprint Track Pants · Midnight','#293f66',75),tailoredVariant('red','Sprint Track Pants · Crimson','#a02c40',75),...pairVariants('Sprint Track Pants',75)]),
    'work-boots':Object.freeze([tailoredVariant('wheat','Wheat Work Boots · Wheat Nubuck','#c08a4a',140),tailoredVariant('black','Wheat Work Boots · Black','#292a29',140),tailoredVariant('brown','Wheat Work Boots · Dark Brown','#60402d',140)]),
    'trail-boots':Object.freeze([tailoredVariant('olive','Trail Hiking Boots · Olive','#6b755c',135),tailoredVariant('sand','Trail Hiking Boots · Sand','#a58d6e',135),tailoredVariant('black','Trail Hiking Boots · Black','#292c31',135)]),
    'runner-shoes':Object.freeze([coordinated('white','Velocity Runners · White / Slate','#e5e6e1',110,'#797d85','legacy-match'),tailoredVariant('red','Velocity Runners · Crimson','#ba3d43',110),tailoredVariant('mint','Velocity Runners · Mint','#79aa9e',110),...pairVariants('Velocity Runners',110)]),
    'court-low':Object.freeze([tailoredVariant('white','Classic Court Low · Triple White','#eae9e3',105),tailoredVariant('black','Classic Court Low · Onyx','#252629',105),coordinated('cream','Classic Court Low · Cream / Gum','#cbb697',105,'#c08a4a','legacy-match'),...pairVariants('Classic Court Low',105)]),
    'court-high':Object.freeze([coordinated('white','Classic Court High · White / Navy','#eae9e3',135,'#293f66','legacy-match'),tailoredVariant('red','Classic Court High · Varsity Red','#ad3544',135),coordinated('black','Classic Court High · Black / Gum','#272727',135,'#c08a4a','legacy-match'),...pairVariants('Classic Court High',135)]),
    'air-retro':Object.freeze([coordinated('white','Airwave Retro 90 · Ice / White','#dce5e8',155,'#eae9e3','legacy-match'),tailoredVariant('red','Airwave Retro 90 · Infrared','#b83a49',155),tailoredVariant('gray','Airwave Retro 90 · Wolf Gray','#797d85',155),...pairVariants('Airwave Retro 90',155)]),
    'air-bubble':Object.freeze([coordinated('silver','Airwave Bubble 97 · Silver / Slate','#abb3c0',185,'#797d85','legacy-match'),tailoredVariant('black','Airwave Bubble 97 · Triple Black','#22252b',185),tailoredVariant('teal','Airwave Bubble 97 · Deep Teal','#3a787a',185),...pairVariants('Airwave Bubble 97',185)]),
    'air-knit':Object.freeze([tailoredVariant('cream','Airwave Knit 270 · Sandstone','#c5bba7',170),tailoredVariant('blue','Airwave Knit 270 · Ocean Blue','#416b9c',170),tailoredVariant('black','Airwave Knit 270 · Onyx','#222329',170),...pairVariants('Airwave Knit 270',170)]),
    'skate-slipon':Object.freeze([tailoredVariant('black','Boardwalk Slip-On · Black','#27282b',70),tailoredVariant('cream','Boardwalk Slip-On · Canvas Cream','#dfd5c4',70),tailoredVariant('navy','Boardwalk Slip-On · Navy','#2c3c56',70)]),
    'penny-loafer':Object.freeze([tailoredVariant('brown','Penny Loafers · Cognac','#855334',115),tailoredVariant('black','Penny Loafers · Black Leather','#272322',115),tailoredVariant('wine','Penny Loafers · Oxblood','#63313a',115)]),
    'oxford-shoes':Object.freeze([Object.freeze({...tailoredVariant('strip-gold','Aurora Gold Oxfords','#aa874b',170),town:'casino-strip'}),tailoredVariant('black','Oxford Dress Shoes · Black Leather','#262526',145),tailoredVariant('brown','Oxford Dress Shoes · Dark Brown','#4c3024',145),tailoredVariant('tan','Oxford Dress Shoes · Cognac','#9b6440',145)]),
    'chelsea-boots':Object.freeze([tailoredVariant('black','Chelsea Ankle Boots · Black','#292625',145),tailoredVariant('brown','Chelsea Ankle Boots · Brown Suede','#79543b',145),tailoredVariant('sand','Chelsea Ankle Boots · Sand','#b89e82',145)]),
    'ballet-flats':Object.freeze([tailoredVariant('black','Ballet Flats · Black','#252527',65),tailoredVariant('rose','Ballet Flats · Dusty Rose','#bc8290',65),tailoredVariant('cream','Ballet Flats · Cream','#e2d8cb',65)]),
    'platform-sneakers':Object.freeze([Object.freeze({...coordinated('strip-neon','Neon Strip Platforms','#26233c',150,'#ed56c2','strip-neon'),town:'casino-strip'}),tailoredVariant('white','Platform Sneakers · White','#e9e6df',115),tailoredVariant('pink','Platform Sneakers · Blush','#c98f9b',115),tailoredVariant('black','Platform Sneakers · Black','#232428',115),...pairVariants('Platform Sneakers',115)]),
    'denim-jacket':Object.freeze([tailoredVariant('blue','Denim Jacket · Washed Blue','#54708c',110),tailoredVariant('black','Denim Jacket · Black Denim','#32353c',110),tailoredVariant('light','Denim Jacket · Light Wash','#9db3c7',110)]),
    'bomber-jacket':Object.freeze([Object.freeze({...coordinated('strip-neon','Neon Strip Bomber','#26233c',180,'#ed56c2','strip-neon'),town:'casino-strip'}),tailoredVariant('green','Varsity Bomber · Forest / Cream','#3a5b49',130),tailoredVariant('navy','Varsity Bomber · Navy / Cream','#263b59',130),tailoredVariant('red','Varsity Bomber · Burgundy','#793647',130)]),
    'crew-sweater':Object.freeze([tailoredVariant('cream','Crewneck Sweater · Oatmeal','#d4c5ae',85),tailoredVariant('blue','Crewneck Sweater · Slate Blue','#536a85',85),tailoredVariant('gray','Crewneck Sweater · Heather Gray','#81838a',85),...solidVariants('Crewneck Sweater',85),...legacyMatchingSolids('Crewneck Sweater',85)]),
    'cargo-pants':Object.freeze([tailoredVariant('olive','Utility Cargo Pants · Olive','#637051',95),tailoredVariant('black','Utility Cargo Pants · Black','#303133',95),tailoredVariant('sand','Utility Cargo Pants · Sand','#b7a281',95),...solidVariants('Utility Cargo Pants',95),...legacyMatchingSolids('Utility Cargo Pants',95)]),
    'wide-leg':Object.freeze([tailoredVariant('black','Wide-Leg Trousers · Black','#2c2a2c',95),tailoredVariant('cream','Wide-Leg Trousers · Cream','#e1d9c8',95),tailoredVariant('navy','Wide-Leg Trousers · Navy','#293952',95)]),
    'graphic-tee':Object.freeze(graphicVariants()),
    ...Object.fromEntries(ORIGINAL_HEADWEAR.map(h=>[h.id,headwearColors()])),
    beanie: Object.freeze([
      variant('black', 'Black', 'beanie/beanie-black.webp', '#151515'),
      variant('white', 'White', 'beanie/beanie-white.webp', '#ededed'),
    ]),
    'baseball-cap': Object.freeze([
      variant('black', 'Black', 'baseball-cap/baseball-cap-black.webp', '#151515'),
      variant('white', 'White', 'baseball-cap/baseball-cap-white.webp', '#ededed'),
    ]),
  }),
  bodySliders: Object.freeze([
    Object.freeze({ key: 'heightScale', label: 'Height', min: 0.82, max: 1.18, step: 0.01, defaultValue: 1 }),
    Object.freeze({ key: 'bodyMass', label: 'Body Build', min: -1, max: 1, step: 0.02, defaultValue: 0 }),
    Object.freeze({ key: 'bodyMuscle', label: 'Muscle', min: 0, max: 1, step: 0.02, defaultValue: 0.18 }),
    Object.freeze({ key: 'nailsLength', label: 'Nail Length', min: 0, max: 1, step: 0.02, defaultValue: 0 }),
    Object.freeze({ key: 'nailsCurve', label: 'Nail Curve', min: 0, max: 1, step: 0.02, defaultValue: 0 }),
  ]),
  faceSliders: Object.freeze([
    ['noseWidth', 'Nose Width', 'Face_NoseWidth_Min', 'Face_NoseWidth_Max'],
    ['noseLength', 'Nose Length', 'Face_NoseLength_Min', 'Face_NoseLength_Max'],
    ['noseHeight', 'Nose Height', 'Face_NoseHeight_Min', 'Face_NoseHeight_Max'],
    ['noseBridge', 'Nose Bridge', 'Face_NoseBridge_Min', 'Face_NoseBridge_Max'],
    ['noseTilt', 'Nose Tilt', 'Face_NoseTilt_Min', 'Face_NoseTilt_Max'],
    ['mouthWidth', 'Mouth Width', 'Face_MouthWidth_Min', 'Face_MouthWidth_Max'],
    ['lipsWidth', 'Lip Fullness', 'Face_LipsWidth_Min', 'Face_LipsWidth_Max'],
    ['cheeks', 'Cheeks', 'Face_Cheeks_Min', 'Face_Cheeks_Max'],
    ['browHeight', 'Brow Height', 'Face_BrowHeight_Min', 'Face_BrowHeight_Max'],
    ['browThickness', 'Brow Thickness', 'Face_BrowThickness_Min', 'Face_BrowThickness_Max'],
    ['browWidth', 'Brow Width', 'Face_BrowWidth_Min', 'Face_BrowWidth_Max'],
    ['browCurve', 'Brow Curve', 'Face_BrowCurve_Min', 'Face_BrowCurve_Max'],
    ['eyeSize', 'Eye Size', 'Face_EyesSize_Min', 'Face_EyesSize_Max'],
    ['earSize', 'Ear Size', 'Face_EarsSize_Min', 'Face_EarsSize_Max'],
    ['earFlare', 'Ear Flare', 'Face_EarsFlare_Min', 'Face_EarsFlare_Max'],
    ['jawWidth', 'Jaw Width', 'Face_JawWidth_Min', 'Face_JawWidth_Max'],
    ['chinWidth', 'Chin Width', 'Face_ChinWidth_Min', 'Face_ChinWidth_Max'],
    ['chinProjection', 'Chin Projection', 'Face_ChinProtrusion_Min', 'Face_ChinProtrusion_Max'],
  ].map(([key, label, minTarget, maxTarget]) => Object.freeze({
    key, label, min: -1, max: 1, step: 0.02, defaultValue: 0, minTarget, maxTarget,
  }))),
});

export const PLAYER_CUSTOM_DEFAULTS = Object.freeze({
  avatarBase: 'sunbox-male-free',
  heightScale: 1,
  bodyMass: 0,
  bodyMuscle: 0.18,
  nailsLength: 0,
  nailsCurve: 0,
  eyeTexture: 'brown02',
  eyelashTexture: '01',
  modularHair: 'crew-cut',
  hairTexture: 'natural',
  hairColor: 'jet',
  facialHair: 'none',
  modularTop: 'tshirt',
  topTexture: 'white',
  modularBottom: 'jeans',
  bottomTexture: 'blue',
  modularShoes: 'basketball',
  shoesTexture: 'white',
  hat: 'none',
  hatTexture: 'black',
  glasses: 'none',
  faceMorphs: Object.freeze(Object.fromEntries(PLAYER_AVATAR_CATALOG.faceSliders.map((slider) => [slider.key, 0]))),
});

const BODY_MIGRATION = Object.freeze({
  slim: { bodyMass: -0.55, bodyMuscle: 0.08 },
  average: { bodyMass: 0, bodyMuscle: 0.18 },
  athletic: { bodyMass: 0.05, bodyMuscle: 0.72 },
  heavy: { bodyMass: 0.68, bodyMuscle: 0.18 },
});
const HEIGHT_MIGRATION = Object.freeze({ short: 0.92, average: 1, tall: 1.08 });

function hasItem(slot, id) {
  return PLAYER_AVATAR_CATALOG.slots[slot].some((entry) => entry.id === id);
}
function hasVariant(group, id) {
  return (PLAYER_AVATAR_CATALOG.variants[group] || []).some((entry) => entry.id === id);
}
function hasHairColor(id) {
  return PLAYER_AVATAR_CATALOG.hairColors.some((entry) => entry.id === id);
}

export function ensurePlayerCustom(custom = {}) {
  const out = custom;
  const oldBody = BODY_MIGRATION[out.body] || BODY_MIGRATION.average;
  if (!PLAYER_AVATAR_CATALOG.skinTones.some((entry) => entry.id === out.skin)) {
    out.skin = PLAYER_AVATAR_CATALOG.skinTones.find((entry) => entry.id === 'umber')?.id
      || PLAYER_AVATAR_CATALOG.skinTones[0]?.id;
  }
  if (!PLAYER_AVATAR_CATALOG.jewelry.some((entry) => entry.id === out.jewelry)) out.jewelry = 'none';
  if (!Number.isFinite(out.heightScale)) out.heightScale = HEIGHT_MIGRATION[out.height] || PLAYER_CUSTOM_DEFAULTS.heightScale;
  out.heightScale = Math.max(0.82, Math.min(1.18, out.heightScale));
  if (!Number.isFinite(out.bodyMass)) out.bodyMass = oldBody.bodyMass;
  if (!Number.isFinite(out.bodyMuscle)) out.bodyMuscle = oldBody.bodyMuscle;
  if (!Number.isFinite(out.nailsLength)) out.nailsLength = PLAYER_CUSTOM_DEFAULTS.nailsLength;
  if (!Number.isFinite(out.nailsCurve)) out.nailsCurve = PLAYER_CUSTOM_DEFAULTS.nailsCurve;
  if (!PLAYER_AVATAR_CATALOG.bases.some(base=>base.id===out.avatarBase&&!base.disabled)) out.avatarBase=PLAYER_CUSTOM_DEFAULTS.avatarBase;
  if (!hasVariant('eyes', out.eyeTexture)) out.eyeTexture = PLAYER_CUSTOM_DEFAULTS.eyeTexture;
  if (!hasVariant('eyelashes', out.eyelashTexture)) out.eyelashTexture = PLAYER_CUSTOM_DEFAULTS.eyelashTexture;

  // Carry the five previously uploaded glTF hairstyles into the modular creator.
  // Reset the old procedural `hair` field afterwards so main.js does not load a
  // second hidden copy onto the fallback head before the modular body arrives.
  if (QUARANTINED_HAIR_IDS.includes(out.modularHair)&&!hasItem('hair',out.modularHair)) {
    out.pendingHairReview=out.modularHair;
  }
  if (!hasItem('hair', out.modularHair) && hasItem('hair', out.hair)) out.modularHair = out.hair;
  if (!hasItem('hair', out.modularHair)) out.modularHair = PLAYER_CUSTOM_DEFAULTS.modularHair;
  if (HAIR_GLTF[out.hair]) out.hair = 'low-fade';
  if (!hasVariant('hair', out.hairTexture)) out.hairTexture = PLAYER_CUSTOM_DEFAULTS.hairTexture;
  if (!hasHairColor(out.hairColor)) out.hairColor = PLAYER_CUSTOM_DEFAULTS.hairColor;

  if (!hasItem('facialHair', out.facialHair)) out.facialHair = PLAYER_CUSTOM_DEFAULTS.facialHair;
  if (!hasItem('top', out.modularTop)) out.modularTop = PLAYER_CUSTOM_DEFAULTS.modularTop;
  if (!hasVariant(out.modularTop, out.topTexture)) out.topTexture = PLAYER_AVATAR_CATALOG.variants[out.modularTop][0].id;
  if (!hasItem('bottom', out.modularBottom)) out.modularBottom = PLAYER_CUSTOM_DEFAULTS.modularBottom;
  if (!hasVariant(out.modularBottom, out.bottomTexture)) out.bottomTexture = PLAYER_AVATAR_CATALOG.variants[out.modularBottom][0].id;
  if (!hasItem('shoes', out.modularShoes)) out.modularShoes = PLAYER_CUSTOM_DEFAULTS.modularShoes;
  if (!hasVariant(out.modularShoes, out.shoesTexture)) out.shoesTexture = PLAYER_AVATAR_CATALOG.variants[out.modularShoes][0].id;
  out.retailUnlocks=Array.isArray(out.retailUnlocks)?[...new Set(out.retailUnlocks.filter(v=>typeof v==='string'))]:[];
  for(const [slot,texture] of [['modularTop','topTexture'],['modularBottom','bottomTexture'],['modularShoes','shoesTexture']]){
    const entry=variantFor(out[slot],out[texture]);
    if(entry?.retail&&!out.retailUnlocks.includes(out[slot]+':'+entry.id)){
      const unlocked=PLAYER_AVATAR_CATALOG.variants[out[slot]].find(v=>!v.retail||out.retailUnlocks.includes(out[slot]+':'+v.id));
      if(unlocked)out[texture]=unlocked.id;else{out[slot]=PLAYER_CUSTOM_DEFAULTS[slot];out[texture]=PLAYER_CUSTOM_DEFAULTS[texture];}
    }
  }
  if (QUARANTINED_HEADWEAR_IDS.includes(out.hat)&&!hasItem('hat',out.hat)){
    out.pendingHeadwearReview={id:out.hat,color:out.hatTexture};
  }
  if (!hasItem('hat', out.hat)) out.hat = PLAYER_CUSTOM_DEFAULTS.hat;
  if (out.hat !== 'none' && !hasVariant(out.hat, out.hatTexture)) out.hatTexture = PLAYER_CUSTOM_DEFAULTS.hatTexture;
  if (!hasItem('glasses', out.glasses)) out.glasses = PLAYER_CUSTOM_DEFAULTS.glasses;
  out.faceMorphs = { ...PLAYER_CUSTOM_DEFAULTS.faceMorphs, ...(out.faceMorphs || {}) };
  return out;
}

export function clonePlayerAppearance(custom = {}) {
  const c = ensurePlayerCustom({ ...custom, faceMorphs: { ...(custom.faceMorphs || {}) } });
  return {
    avatarBase: c.avatarBase,
    retailUnlocks: [...c.retailUnlocks],
    skin: c.skin,
    hairColor: c.hairColor,
    jewelry: c.jewelry,
    heightScale: c.heightScale,
    bodyMass: c.bodyMass,
    bodyMuscle: c.bodyMuscle,
    nailsLength: c.nailsLength,
    nailsCurve: c.nailsCurve,
    eyeTexture: c.eyeTexture,
    eyelashTexture: c.eyelashTexture,
    modularHair: c.modularHair,
    ...(c.pendingHairReview?{pendingHairReview:c.pendingHairReview}:{}),
    ...(c.pendingHeadwearReview?{pendingHeadwearReview:{...c.pendingHeadwearReview}}:{}),
    hairTexture: c.hairTexture,
    facialHair: c.facialHair,
    modularTop: c.modularTop,
    topTexture: c.topTexture,
    modularBottom: c.modularBottom,
    bottomTexture: c.bottomTexture,
    modularShoes: c.modularShoes,
    shoesTexture: c.shoesTexture,
    hat: c.hat,
    hatTexture: c.hatTexture,
    glasses: c.glasses,
    faceMorphs: { ...c.faceMorphs },
  };
}

export function applyPlayerAppearance(target, appearance) {
  if (!target || !appearance) return target;
  // A saved outfit is an appearance, never an entitlement or purchase receipt.
  const unlocks=[...ensurePlayerCustom(target).retailUnlocks];
  Object.assign(target, appearance, { retailUnlocks:unlocks,faceMorphs: { ...(appearance.faceMorphs || {}) } });
  return ensurePlayerCustom(target);
}

export function variantFor(group, id) {
  const list = PLAYER_AVATAR_CATALOG.variants[group] || [];
  return list.find((entry) => entry.id === id) || list[0] || null;
}
