// Example stories shown on the creation page and used to render the public gallery.
export const STORY_EXAMPLES = [
  {
    id: 'pauvre-riche', label: 'Pauvre → riche', story:
      "Un garçon pauvre vit dans une petite maison. Un jour, il découvre un objet mystérieux qui change complètement sa vie. Il devient progressivement riche, achète une grande maison et transforme son apparence."
  },
  {
    id: 'ecole', label: 'Histoire scolaire', story:
      "Léa est une élève timide qui a peur de répondre en classe. Un matin, sa professeure lui confie un exposé devant toute l'école. Elle travaille dur, répète chaque soir et finit par présenter un projet brillant. Toute la classe l'applaudit et Léa devient la nouvelle déléguée."
  },
  {
    id: 'fantastique', label: 'Histoire fantastique', story:
      "Sacha trouve une porte lumineuse cachée derrière le parc de son quartier. Il l'ouvre et découvre une ville flottante habitée par des créatures étranges. Une tempête de cristaux menace de tout détruire. Sacha et une jeune guide courageuse unissent leurs forces pour sauver la cité et rentrer chez eux."
  },
  {
    id: 'amitie', label: 'Histoire d’amitié', story:
      "Malik et Chloé sont voisins mais ils ne se parlent jamais. Un jour de pluie, le vélo de Chloé est cassé devant l'école. Malik l'aide à le réparer dans le parc. Ils rient, partagent un goûter et deviennent meilleurs amis pour la vie."
  },
  {
    id: 'famille', label: 'Histoire familiale', story:
      "Inès et sa petite sœur vivent avec leur mère dans un appartement modeste. Leur mère travaille tard et rentre fatiguée chaque soir. Les deux sœurs préparent un dîner surprise pour son anniversaire. Quand leur mère découvre la table décorée, elle pleure de joie et toute la famille fête cette belle soirée."
  },
  {
    id: 'humour', label: 'Histoire humoristique', story:
      "Théo veut impressionner ses amis au parc avec un tour de skate. Il s'élance, saute, mais atterrit dans un tas de feuilles. Un chien vole alors son sandwich et toute la bande court après lui. Finalement, le chien revient avec le sandwich et devient la mascotte du quartier."
  },
  {
    id: 'reussite', label: 'Histoire de réussite', story:
      "Yasmine travaille dans un petit magasin de quartier et rêve d'ouvrir son propre restaurant. Elle économise pendant des années et invente une recette secrète. Le jour de l'ouverture, une longue file d'attente se forme devant sa porte. Son restaurant devient le plus célèbre de la ville."
  },
  {
    id: 'mystere', label: 'Histoire mystérieuse', story:
      "Nora découvre une lettre ancienne cachée dans le bureau de son grand-père. Elle indique un trésor enfoui sous la vieille école. Avec son ami Lucas, elle suit les indices dans les rues de la ville. Ils trouvent un coffre rempli de souvenirs de famille et comprennent que le vrai trésor est leur histoire."
  }
];

// Histories used for the public gallery (rendered by the real engine, see scripts/render-examples.mjs).
export const GALLERY_EXAMPLES = [
  { id: 'demo-pauvre-riche', title: 'Du petit quartier à la grande villa', category: 'Transformation pauvre → riche', storyId: 'pauvre-riche', city: 'newyork', format: '9:16', quality: 480, cast: ['hugo'], music: 'rise' },
  { id: 'demo-ecole', title: 'Le jour de l’exposé', category: 'Histoire scolaire', storyId: 'ecole', city: 'paris', format: '16:9', quality: 480, cast: ['lea', 'sofia'], music: 'warm' },
  { id: 'demo-fantastique', title: 'La porte de la ville flottante', category: 'Histoire fantastique', storyId: 'fantastique', city: 'tokyo', format: '9:16', quality: 480, cast: ['sacha', 'nora'], music: 'epic' },
  { id: 'demo-amitie', title: 'Le vélo sous la pluie', category: 'Histoire d’amitié', storyId: 'amitie', city: 'london', format: '1:1', quality: 480, cast: ['malik', 'chloe'], music: 'playful' },
  { id: 'demo-famille', title: 'Le dîner surprise', category: 'Histoire familiale', storyId: 'famille', city: 'paris', format: '9:16', quality: 480, cast: ['ines', 'lea'], music: 'warm' },
  { id: 'demo-humour', title: 'La chute de skate', category: 'Histoire humoristique', storyId: 'humour', city: 'newyork', format: '16:9', quality: 480, cast: ['theo', 'malik'], music: 'playful' },
  { id: 'demo-reussite', title: 'Le restaurant de Yasmine', category: 'Histoire de réussite', storyId: 'reussite', city: 'dubai', format: '9:16', quality: 480, cast: ['yasmine', 'adam'], music: 'rise' },
  { id: 'demo-mystere', title: 'La lettre du grand-père', category: 'Histoire mystérieuse', storyId: 'mystere', city: 'london', format: '9:16', quality: 480, cast: ['nora', 'lucas'], music: 'mystery' }
];
