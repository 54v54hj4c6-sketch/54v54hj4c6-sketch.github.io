// The five cities define the universe of every creation. Locations are built from the city.
export const CITIES = [
  { id: 'newyork', name: 'New York', country: 'États-Unis', tagline: 'Gratte-ciel, grandes avenues, énergie américaine',
    description: 'Des tours vertigineuses, des taxis jaunes et des écrans géants. L’école, la petite maison et la villa prennent l’accent de la Grosse Pomme.',
    colors: { sky: '#6FA8FF', accent: '#FACC15', accent2: '#EF4444', ground: '#4B5563', building: '#64748B', building2: '#94A3B8' } },
  { id: 'paris', name: 'Paris', country: 'France', tagline: 'Tour Eiffel, immeubles haussmanniens, cafés',
    description: 'Des façades en pierre, des toits en zinc, des guéridons et la Tour Eiffel en blocs. Un décor romantique pour toutes les histoires.',
    colors: { sky: '#9EC5FF', accent: '#F4C95D', accent2: '#E4572E', ground: '#6B7280', building: '#E8D8B8', building2: '#B9C6D6' } },
  { id: 'tokyo', name: 'Tokyo', country: 'Japon', tagline: 'Enseignes lumineuses, ruelles animées, cerisiers',
    description: 'Des néons roses et bleus, des distributeurs automatiques, des toits incurvés et des pétales de sakura. L’énergie d’un quartier japonais.',
    colors: { sky: '#4C3A8A', accent: '#FF4FA3', accent2: '#37E6FF', ground: '#2B2D42', building: '#3B3F5C', building2: '#6C5CE7' } },
  { id: 'dubai', name: 'Dubaï', country: 'Émirats arabes unis', tagline: 'Tours géantes, or, luxe et désert',
    description: 'Des gratte-ciel dorés et des palmiers, des voitures de sport et une lumière chaude. Le décor idéal des histoires de réussite.',
    colors: { sky: '#FFC58A', accent: '#F5C451', accent2: '#22C55E', ground: '#C9A678', building: '#D8C3A5', building2: '#8FB8D8' } },
  { id: 'london', name: 'Londres', country: 'Royaume-Uni', tagline: 'Bus rouges, Big Ben, ruelles britanniques',
    description: 'Des bus à étage, des cabines téléphoniques rouges, des maisons en briques et une grande horloge. Le charme britannique en blocs.',
    colors: { sky: '#9FB4C7', accent: '#DC2626', accent2: '#2563EB', ground: '#4B5563', building: '#9A6B52', building2: '#C8B6A6' } }
];

export const CITIES_BY_ID = Object.fromEntries(CITIES.map(c => [c.id, c]));

export const LOCATION_LABELS = {
  street: 'Rue principale', park: 'Parc', modest_home: 'Petite maison', villa: 'Grande villa',
  luxury_apartment: 'Appartement luxueux', school: 'École', shop: 'Magasin', restaurant: 'Restaurant', office: 'Bureau'
};
