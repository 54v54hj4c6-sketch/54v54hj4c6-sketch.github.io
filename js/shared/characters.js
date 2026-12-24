// Shared character data: used by the browser (gallery + editor) and by the Node server.
// A character has an IDENTITY (what never changes) and an APPEARANCE (what can evolve per scene).

export const SKIN_TONES = ['#F8D9C2', '#EFC19D', '#D59A6E', '#A86B45', '#7A4A2F', '#4F2F1F'];
export const HAIR_COLORS = ['#17151A', '#4A2E1E', '#7B4A26', '#B07A3C', '#E2C16B', '#C4502A', '#B8B8C2', '#E879B9', '#3D7BFF', '#F1EEE8', '#36B37E'];
export const EYE_COLORS = ['#5B3A1E', '#8A6A3A', '#3E8E5A', '#3A7BD5', '#7C8794', '#D99A2B', '#6B3FA0'];
export const COLOR_PALETTE = ['#3B9EFF', '#FFFFFF', '#17171C', '#3B82F6', '#EF4444', '#F97316', '#FACC15', '#22C55E', '#14B8A6', '#8B5CF6', '#EC4899', '#92400E', '#94A3B8', '#0F172A'];

export const FACE_SHAPES = [
  { id: 'square', label: 'Carré' }, { id: 'round', label: 'Rond' }, { id: 'long', label: 'Allongé' },
  { id: 'heart', label: 'Cœur' }, { id: 'oval', label: 'Ovale' }
];
export const HAIR_STYLES = [
  { id: 'buzz', label: 'Tondu', length: 'short' }, { id: 'short', label: 'Court', length: 'short' },
  { id: 'quiff', label: 'Banane', length: 'short' }, { id: 'sidepart', label: 'Raie sur le côté', length: 'short' },
  { id: 'mohawk', label: 'Crête', length: 'short' }, { id: 'curly', label: 'Bouclé court', length: 'short' },
  { id: 'afro', label: 'Afro', length: 'medium' }, { id: 'bald', label: 'Rasé', length: 'short' },
  { id: 'long', label: 'Long lisse', length: 'long' }, { id: 'wavy', label: 'Long ondulé', length: 'long' },
  { id: 'bob', label: 'Carré', length: 'medium' }, { id: 'ponytail', label: 'Queue de cheval', length: 'long' },
  { id: 'buns', label: 'Chignons', length: 'long' }, { id: 'pixie', label: 'Pixie', length: 'short' },
  { id: 'braids', label: 'Tresses', length: 'long' }, { id: 'curls', label: 'Boucles longues', length: 'long' }
];
export const HAIR_LENGTHS = [{ id: 'short', label: 'Court' }, { id: 'medium', label: 'Mi-long' }, { id: 'long', label: 'Long' }];
export const EYE_SHAPES = [
  { id: 'round', label: 'Ronds' }, { id: 'almond', label: 'Amandes' }, { id: 'sharp', label: 'Félins' }, { id: 'sleepy', label: 'Détendus' }
];
export const EXPRESSIONS = [
  { id: 'neutral', label: 'Neutre' }, { id: 'smile', label: 'Sourire' }, { id: 'sad', label: 'Tristesse' },
  { id: 'angry', label: 'Colère' }, { id: 'surprised', label: 'Surprise' }
];
export const TOP_STYLES = [
  { id: 'tshirt', label: 'T-shirt' }, { id: 'hoodie', label: 'Sweat à capuche' }, { id: 'shirt', label: 'Chemise' },
  { id: 'suit', label: 'Veste de costume' }, { id: 'sweater', label: 'Pull' }, { id: 'tank', label: 'Débardeur' },
  { id: 'blouse', label: 'Blouse' }, { id: 'sport', label: 'Tenue sportive' }
];
export const OUTER_STYLES = [
  { id: 'none', label: 'Aucune' }, { id: 'open_jacket', label: 'Veste ouverte' }, { id: 'blazer', label: 'Blazer' },
  { id: 'coat', label: 'Manteau long' }, { id: 'denim', label: 'Veste en jean' }
];
export const BOTTOM_STYLES = [
  { id: 'jeans', label: 'Jean' }, { id: 'pants', label: 'Pantalon' }, { id: 'shorts', label: 'Short' },
  { id: 'skirt', label: 'Jupe' }, { id: 'leggings', label: 'Legging' }, { id: 'dress', label: 'Robe (aucun bas)' }
];
export const SHOE_STYLES = [
  { id: 'sneakers', label: 'Baskets' }, { id: 'boots', label: 'Bottes' }, { id: 'heels', label: 'Talons' }, { id: 'sandals', label: 'Sandales' }
];
export const GLASSES = [{ id: 'none', label: 'Aucune' }, { id: 'round', label: 'Lunettes rondes' }, { id: 'square', label: 'Lunettes carrées' }, { id: 'sunglasses', label: 'Lunettes de soleil' }];
export const HEADWEAR = [{ id: 'none', label: 'Aucun' }, { id: 'cap', label: 'Casquette' }, { id: 'beanie', label: 'Bonnet' }, { id: 'tophat', label: 'Haut-de-forme' }, { id: 'bucket', label: 'Bob' }, { id: 'crown', label: 'Couronne' }];
export const BAGS = [{ id: 'none', label: 'Aucun' }, { id: 'backpack', label: 'Sac à dos' }, { id: 'handbag', label: 'Sac à main' }, { id: 'shopper', label: 'Sac de courses' }];
export const CHAINS = [{ id: 'none', label: 'Aucune' }, { id: 'silver', label: 'Chaîne argent' }, { id: 'gold', label: 'Chaîne dorée' }];
export const BUILDS = [{ id: 'slim', label: 'Fin' }, { id: 'medium', label: 'Moyen' }, { id: 'athletic', label: 'Athlétique' }, { id: 'broad', label: 'Large' }];
export const HEIGHTS = [{ id: 'small', label: 'Petit', value: 0.93 }, { id: 'medium', label: 'Moyen', value: 1.0 }, { id: 'tall', label: 'Grand', value: 1.07 }];

const look = (skin, faceShape, hairStyle, hairColor, eyeColor, eyeShape, build, height='medium') => ({
  skin, faceShape, hairStyle, hairColor, eyeColor, eyeShape, build, height,
  defaultExpression: 'neutral', hairlength: HAIR_STYLES.find(h => h.id === hairStyle)?.length || 'short'
});
const wear = (topStyle, topColor, bottomStyle, bottomColor, shoesStyle, shoesColor, extra={}) => ({
  topStyle, topColor, bottomStyle, bottomColor, shoesStyle, shoesColor,
  outerStyle: 'none', outerColor: '#17171C', dressColor: topColor, wealth: 'middle',
  glasses: 'none', headwear: 'none', headwearColor: '#EF4444', bag: 'none', bagColor: '#7C3AED',
  watch: false, chain: 'none', earrings: false, ...extra
});

export const PREDEFINED_CHARACTERS = [
  // ---------- 10 masculine ----------
  { id: 'hugo', name: 'Hugo', gender: 'male', tagline: 'Le débrouillard au grand cœur', personality: 'Généreux, timide, persévérant',
    identity: look('#F1C9A5', 'square', 'short', '#4A2E1E', '#5B3A1E', 'round', 'slim'),
    appearance: wear('tshirt', '#F2F2F2', 'jeans', '#3B6EA5', 'sneakers', '#D9483B', { outerStyle: 'open_jacket', outerColor: '#6B7280', wealth: 'modest' }) },
  { id: 'malik', name: 'Malik', gender: 'male', tagline: 'Le sportif au sourire facile', personality: 'Loyal, énergique, blagueur',
    identity: look('#7A4A2F', 'oval', 'buzz', '#17151A', '#5B3A1E', 'almond', 'athletic', 'tall'),
    appearance: wear('hoodie', '#F97316', 'pants', '#27324A', 'sneakers', '#FFFFFF', { chain: 'silver', wealth: 'modest' }) },
  { id: 'lucas', name: 'Lucas', gender: 'male', tagline: 'Le cerveau de la bande', personality: 'Curieux, méthodique, calme',
    identity: look('#F8D9C2', 'oval', 'sidepart', '#E8CC85', '#3A7BD5', 'almond', 'slim'),
    appearance: wear('tshirt', '#FFFFFF', 'jeans', '#3B6EA5', 'sneakers', '#FFFFFF', { outerStyle: 'open_jacket', outerColor: '#5B8DEF', wealth: 'middle' }) },
  { id: 'noah', name: 'Noah', gender: 'male', tagline: 'Le rebelle au cœur tendre', personality: 'Audacieux, franc, protecteur',
    identity: look('#EFC19D', 'square', 'mohawk', '#3D7BFF', '#7C8794', 'sharp', 'medium'),
    appearance: wear('tshirt', '#17171C', 'jeans', '#1F2937', 'boots', '#111111', { outerStyle: 'open_jacket', outerColor: '#3A2A22', earrings: true, chain: 'silver', wealth: 'modest' }) },
  { id: 'ethan', name: 'Ethan', gender: 'male', tagline: 'L’homme d’affaires élégant', personality: 'Sûr de lui, ambitieux, stratège',
    identity: look('#EFC19D', 'oval', 'quiff', '#E2C16B', '#3A7BD5', 'almond', 'medium', 'tall'),
    appearance: wear('suit', '#0F172A', 'pants', '#0F172A', 'heels', '#111111', { outerStyle: 'blazer', outerColor: '#1E3A5F', glasses: 'sunglasses', watch: true, chain: 'gold', wealth: 'rich' }) },
  { id: 'rayan', name: 'Rayan', gender: 'male', tagline: 'L’artiste de la ville', personality: 'Rêveur, créatif, optimiste',
    identity: look('#D59A6E', 'round', 'curly', '#17151A', '#5B3A1E', 'round', 'slim'),
    appearance: wear('tshirt', '#FACC15', 'jeans', '#3F5F8A', 'sneakers', '#FFFFFF', { bag: 'backpack', bagColor: '#7C3AED', outerStyle: 'denim', outerColor: '#3B6EA5', wealth: 'modest' }) },
  { id: 'theo', name: 'Théo', gender: 'male', tagline: 'La machine à énergie', personality: 'Compétitif, joyeux, direct',
    identity: look('#F8D9C2', 'square', 'short', '#C4502A', '#3E8E5A', 'sharp', 'athletic', 'tall'),
    appearance: wear('sport', '#22C55E', 'shorts', '#17171C', 'sneakers', '#3B9EFF', { headwear: 'cap', headwearColor: '#22C55E', watch: true, wealth: 'middle' }) },
  { id: 'gabin', name: 'Gabin', gender: 'male', tagline: 'Le campagnard fidèle', personality: 'Patient, solide, attachant',
    identity: look('#EFC19D', 'long', 'wavy', '#7B4A26', '#8A6A3A', 'sleepy', 'broad'),
    appearance: wear('sweater', '#8B5E34', 'pants', '#3F4A2E', 'boots', '#4A2F1B', { headwear: 'beanie', headwearColor: '#2F6F3E', wealth: 'modest' }) },
  { id: 'sacha', name: 'Sacha', gender: 'male', tagline: 'Le mystérieux du quartier', personality: 'Observateur, énigmatique, cultivé',
    identity: look('#F1C9A5', 'heart', 'curls', '#B8B8C2', '#6B3FA0', 'sharp', 'slim', 'small'),
    appearance: wear('sweater', '#4C1D95', 'pants', '#17151A', 'boots', '#2A1A12', { outerStyle: 'coat', outerColor: '#2E1065', wealth: 'middle' }) },
  { id: 'adam', name: 'Adam', gender: 'male', tagline: 'L’étudiant toujours prêt', personality: 'Appliqué, drôle, fidèle',
    identity: look('#A86B45', 'round', 'afro', '#17151A', '#5B3A1E', 'round', 'medium'),
    appearance: wear('hoodie', '#2563EB', 'pants', '#111827', 'sneakers', '#F97316', { bag: 'backpack', bagColor: '#111827', glasses: 'square', wealth: 'modest' }) },
  // ---------- 10 feminine ----------
  { id: 'lea', name: 'Léa', gender: 'female', tagline: 'La douce au grand cœur', personality: 'Bienveillante, sensible, courageuse',
    identity: look('#F8D9C2', 'heart', 'long', '#8B5A2B', '#3E8E5A', 'round', 'slim'),
    appearance: wear('blouse', '#F9A8D4', 'skirt', '#7C3AED', 'heels', '#F472B6', { earrings: true, wealth: 'middle' }) },
  { id: 'maya', name: 'Maya', gender: 'female', tagline: 'L’icône de la mode', personality: 'Charismatique, exigeante, tendre',
    identity: look('#D59A6E', 'oval', 'buns', '#17151A', '#5B3A1E', 'sharp', 'slim', 'tall'),
    appearance: wear('tshirt', '#DC2626', 'dress', '#DC2626', 'heels', '#111111', { bag: 'handbag', bagColor: '#DC2626', earrings: true, chain: 'gold', glasses: 'sunglasses', wealth: 'rich' }) },
  { id: 'sofia', name: 'Sofia', gender: 'female', tagline: 'La première de la classe', personality: 'Organisée, douce, déterminée',
    identity: look('#EFC19D', 'round', 'bob', '#4A2E1E', '#5B3A1E', 'almond', 'medium'),
    appearance: wear('sweater', '#F5E6C8', 'skirt', '#5B8DEF', 'sneakers', '#FFFFFF', { glasses: 'round', bag: 'backpack', bagColor: '#5B8DEF', wealth: 'middle' }) },
  { id: 'jade', name: 'Jade', gender: 'female', tagline: 'La sportive imbattable', personality: 'Déterminée, loyale, rapide',
    identity: look('#A86B45', 'square', 'ponytail', '#17151A', '#5B3A1E', 'sharp', 'athletic', 'tall'),
    appearance: wear('sport', '#8B5CF6', 'leggings', '#1F2937', 'sneakers', '#3B9EFF', { watch: true, bag: 'shopper', bagColor: '#111827', wealth: 'modest' }) },
  { id: 'emma', name: 'Emma', gender: 'female', tagline: 'La héritière insouciante', personality: 'Élégante, spontanée, généreuse',
    identity: look('#F8D9C2', 'oval', 'wavy', '#E2C16B', '#3A7BD5', 'almond', 'slim', 'tall'),
    appearance: wear('blouse', '#1E3A8A', 'dress', '#1E3A8A', 'heels', '#E2C16B', { bag: 'handbag', bagColor: '#E2C16B', earrings: true, chain: 'gold', watch: true, wealth: 'rich' }) },
  { id: 'lina', name: 'Lina', gender: 'female', tagline: 'L’artiste colorée', personality: 'Créative, spontanée, libre',
    identity: look('#EFC19D', 'heart', 'pixie', '#E879B9', '#6B3FA0', 'round', 'slim', 'small'),
    appearance: wear('tshirt', '#FACC15', 'jeans', '#3B6EA5', 'sneakers', '#EC4899', { earrings: true, bag: 'shopper', bagColor: '#14B8A6', wealth: 'modest' }) },
  { id: 'nora', name: 'Nora', gender: 'female', tagline: 'La mystérieuse de l’ancienne rue', personality: 'Mystérieuse, intelligente, loyale',
    identity: look('#C98A5E', 'square', 'long', '#17151A', '#3E8E5A', 'sleepy', 'slim'),
    appearance: wear('sweater', '#7F1D1D', 'pants', '#17151A', 'boots', '#1F1410', { outerStyle: 'coat', outerColor: '#4C0519', wealth: 'middle' }) },
  { id: 'chloe', name: 'Chloé', gender: 'female', tagline: 'Le rayon de soleil', personality: 'Solaire, optimiste, bavarde',
    identity: look('#F8D9C2', 'round', 'curly', '#E2C16B', '#3E8E5A', 'round', 'medium'),
    appearance: wear('tshirt', '#FFFFFF', 'jeans', '#60A5FA', 'sneakers', '#F97316', { bag: 'backpack', bagColor: '#F97316', earrings: true, wealth: 'modest' }) },
  { id: 'ines', name: 'Inès', gender: 'female', tagline: 'La voisine sur qui compter', personality: 'Pragmatique, franche, généreuse',
    identity: look('#D59A6E', 'heart', 'bob', '#7B4A26', '#8A6A3A', 'almond', 'medium', 'small'),
    appearance: wear('sweater', '#2F6F5E', 'jeans', '#374151', 'boots', '#3A2A22', { bag: 'shopper', bagColor: '#B45309', glasses: 'square', wealth: 'modest' }) },
  { id: 'yasmine', name: 'Yasmine', gender: 'female', tagline: 'L’élégance naturelle', personality: 'Posée, brillante, ambitieuse',
    identity: look('#A86B45', 'oval', 'curls', '#4A2E1E', '#5B3A1E', 'almond', 'medium', 'tall'),
    appearance: wear('blouse', '#FFFFFF', 'pants', '#D4AF37', 'heels', '#111111', { outerStyle: 'blazer', outerColor: '#3B2F2F', bag: 'handbag', bagColor: '#111111', earrings: true, watch: true, chain: 'gold', wealth: 'rich' }) }
];

export const CHARACTERS_BY_ID = Object.fromEntries(PREDEFINED_CHARACTERS.map(c => [c.id, c]));

export function cloneCharacter(c) {
  return JSON.parse(JSON.stringify(c));
}

export function makeCustomCharacter(seed = 'custom-1', name = 'Mon personnage', gender = 'male') {
  const base = cloneCharacter(PREDEFINED_CHARACTERS[gender === 'female' ? 10 : 0]);
  base.id = seed;
  base.name = name;
  base.gender = gender;
  base.custom = true;
  base.tagline = 'Créé sur mesure';
  base.personality = 'Unique';
  return base;
}

// Editor options grouped for the UI.
export const EDITOR_GROUPS = {
  hair: { color: HAIR_COLORS, style: HAIR_STYLES, length: HAIR_LENGTHS },
  eyes: { color: EYE_COLORS, shape: EYE_SHAPES, expression: EXPRESSIONS },
  skin: SKIN_TONES,
  face: FACE_SHAPES,
  build: BUILDS,
  height: HEIGHTS,
  top: TOP_STYLES,
  outer: OUTER_STYLES,
  bottom: BOTTOM_STYLES,
  shoes: SHOE_STYLES,
  palette: COLOR_PALETTE,
  glasses: GLASSES,
  headwear: HEADWEAR,
  bags: BAGS,
  chains: CHAINS
};

// Appearance presets applied automatically per scene according to the story.
export const WEALTH_PRESETS = {
  poor: {
    male: { topStyle: 'tshirt', topColor: '#D6D3D1', bottomStyle: 'pants', bottomColor: '#57534E', shoesStyle: 'sneakers', shoesColor: '#A8A29E', outerStyle: 'none', glasses: 'none', watch: false, chain: 'none', headwear: 'none' },
    female: { topStyle: 'sweater', topColor: '#D6D3D1', bottomStyle: 'skirt', bottomColor: '#78716C', shoesStyle: 'sandals', shoesColor: '#A8A29E', outerStyle: 'none', glasses: 'none', watch: false, chain: 'none', headwear: 'none' }
  },
  rich: {
    male: { topStyle: 'suit', topColor: '#0F172A', bottomStyle: 'pants', bottomColor: '#0F172A', shoesStyle: 'boots', shoesColor: '#0A0A0A', outerStyle: 'blazer', outerColor: '#1E3A5F', watch: true, chain: 'gold', bag: 'none', glasses: 'sunglasses' },
    female: { topStyle: 'blouse', topColor: '#F5F0E6', bottomStyle: 'dress', bottomColor: '#B91C5C', dressColor: '#B91C5C', shoesStyle: 'heels', shoesColor: '#D4AF37', outerStyle: 'blazer', outerColor: '#F5F0E6', watch: true, chain: 'gold', bag: 'handbag', bagColor: '#D4AF37', earrings: true, glasses: 'sunglasses' }
  }
};
