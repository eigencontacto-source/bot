/**
 * Template for all 30 clients from "Fichas de cliente Ecomsulting Bot"
 * 
 * Password pattern: BusinessName#2025
 * 
 * TODO: Fill in the details from each Word document
 */

export const ALL_CLIENTS_DATA = [
  // 1. Almanza Real
  {
    name: 'Almanza Real',
    email: 'contact@almanzareal.com', // TODO: Update with real email
    username: 'almanzareal',
    password: 'AlmanzaReal#2025',
    businessInfo: {
      startDate: '2025-01-01', // TODO: Get from document
      businessName: 'Almanza Real',
      // TODO: Add address, website, instagram, etc. from document
      businessType: 'E-commerce / Tienda Online',
      experienceLevel: 'Principiante'
    },
    sessions: [], // TODO: Extract session notes from document
    challenges: [], // TODO: Extract challenges
    tools: { shopify: true }, // TODO: Update based on document
    preferredCategories: ['Shopify Basics']
  },

  // 2. Arthethm
  {
    name: 'Arthethm',
    email: 'contact@arthethm.com',
    username: 'arthethm',
    password: 'Arthethm#2025',
    businessInfo: {
      businessName: 'Arthethm',
      businessType: 'E-commerce / Tienda Online',
      experienceLevel: 'Intermedio'
    },
    sessions: [],
    challenges: [],
    tools: {},
    preferredCategories: []
  },

  // 3. BesselFriends
  {
    name: 'BesselFriends',
    email: 'contact@besselfriends.com',
    username: 'besselfriends',
    password: 'BesselFriends#2025',
    businessInfo: {
      businessName: 'BesselFriends',
      businessType: 'E-commerce / Tienda Online',
      experienceLevel: 'Intermedio'
    },
    sessions: [],
    challenges: [],
    tools: {},
    preferredCategories: []
  },

  // 4. Cataleya Moda
  {
    name: 'Cataleya Moda',
    email: 'contact@cataleyamoda.com',
    username: 'cataleyamoda',
    password: 'CataleyaModa#2025',
    businessInfo: {
      businessName: 'Cataleya Moda',
      businessType: 'E-commerce / Tienda Online',
      experienceLevel: 'Intermedio'
    },
    sessions: [],
    challenges: [],
    tools: {},
    preferredCategories: []
  },

  // 5. Cosywell
  {
    name: 'Cosywell',
    email: 'contact@cosywell.com',
    username: 'cosywell',
    password: 'Cosywell#2025',
    businessInfo: {
      businessName: 'Cosywell',
      businessType: 'E-commerce / Tienda Online',
      experienceLevel: 'Intermedio'
    },
    sessions: [],
    challenges: [],
    tools: {},
    preferredCategories: []
  },

  // 6. Dorminoite
  {
    name: 'Dorminoite',
    email: 'contact@dorminoite.com',
    username: 'dorminoite',
    password: 'Dorminoite#2025',
    businessInfo: {
      businessName: 'Dorminoite - INDUSTRIA GALLEGA DEL DESCANSO SL',
      businessType: 'E-commerce / Tienda Online',
      experienceLevel: 'Intermedio'
    },
    sessions: [],
    challenges: [],
    tools: {},
    preferredCategories: []
  },

  // 7. Ebella
  {
    name: 'Ebella',
    email: 'contact@ebella.com',
    username: 'ebella',
    password: 'Ebella#2025',
    businessInfo: {
      businessName: 'Ebella',
      businessType: 'E-commerce / Tienda Online',
      experienceLevel: 'Intermedio'
    },
    sessions: [],
    challenges: [],
    tools: {},
    preferredCategories: []
  },

  // 8. El Armario de tu Hermana
  {
    name: 'El Armario de tu Hermana',
    email: 'contact@elarmariodetuhermana.com',
    username: 'elarmariodetuhermana',
    password: 'ElArmario#2025',
    businessInfo: {
      businessName: 'El Armario de tu Hermana',
      businessType: 'E-commerce / Tienda Online',
      experienceLevel: 'Intermedio'
    },
    sessions: [],
    challenges: [],
    tools: {},
    preferredCategories: []
  },

  // 9. Freshly Nails
  {
    name: 'Freshly Nails',
    email: 'contact@freshlynails.com',
    username: 'freshlynails',
    password: 'FreshlyNails#2025',
    businessInfo: {
      businessName: 'Freshly Nails',
      businessType: 'E-commerce / Tienda Online',
      experienceLevel: 'Intermedio'
    },
    sessions: [],
    challenges: [],
    tools: {},
    preferredCategories: []
  },

  // 10. Ikigai Bonsai
  {
    name: 'Ikigai Bonsai',
    email: 'contact@ikigaibonsai.com',
    username: 'ikigaibonsai',
    password: 'IkigaiBonsai#2025',
    businessInfo: {
      businessName: 'Ikigai Bonsai',
      businessType: 'E-commerce / Tienda Online',
      experienceLevel: 'Intermedio'
    },
    sessions: [],
    challenges: [],
    tools: {},
    preferredCategories: []
  },

  // 11. Isla Moda Infantil - Misi
  {
    name: 'Isla Moda Infantil - Misi',
    email: 'contact@islamoda.com',
    username: 'islamoda',
    password: 'IslaModa#2025',
    businessInfo: {
      businessName: 'Isla Moda Infantil - Misi',
      businessType: 'E-commerce / Tienda Online',
      experienceLevel: 'Intermedio'
    },
    sessions: [],
    challenges: [],
    tools: {},
    preferredCategories: []
  },

  // 12. Jas Vintage (EXAMPLE - ALREADY FILLED)
  {
    name: 'Jas Vintage',
    email: 'contact@jasvintage.com',
    username: 'jasvintage',
    password: 'JasVintage#2025',
    businessInfo: {
      startDate: '2025-04-10',
      businessName: 'Jas Vintage',
      address: 'C/ grau sala ,10 Lloret de mar, 17310 Girona',
      website: 'https://jasvintage.com/',
      instagram: 'Jas.vintage',
      businessType: 'E-commerce / Tienda Online',
      monthlyRevenue: '$5,000 - $10,000/mes',
      experienceLevel: 'Intermedio (6 meses - 2 años)'
    },
    sessions: [
      {
        date: '2025-07-30',
        notes: 'Se le enseñó las buenas prácticas de como gestionar las campañas.',
        topics: ['campaign-management', 'metrics'],
        commitments: ['Enviar videos de teoría'],
        advisor: 'Kenne'
      }
    ],
    challenges: ['No ha vendido nada', 'Bajo ROAS'],
    tools: {
      shopify: true,
      klaviyo: true,
      metaAds: true,
      hotjar: true,
      pixelInstalled: false
    },
    preferredCategories: ['Meta Ads', 'Email Marketing']
  },

  // 13. Kazumipmu
  {
    name: 'Kazumipmu',
    email: 'contact@kazumipmu.com',
    username: 'kazumipmu',
    password: 'Kazumipmu#2025',
    businessInfo: {
      businessName: 'Kazumipmu',
      businessType: 'E-commerce / Tienda Online',
      experienceLevel: 'Intermedio'
    },
    sessions: [],
    challenges: [],
    tools: {},
    preferredCategories: []
  },

  // 14. Kiddofan
  {
    name: 'Kiddofan',
    email: 'contact@kiddofan.com',
    username: 'kiddofan',
    password: 'Kiddofan#2025',
    businessInfo: {
      businessName: 'Kiddofan',
      businessType: 'E-commerce / Tienda Online',
      experienceLevel: 'Intermedio'
    },
    sessions: [],
    challenges: [],
    tools: {},
    preferredCategories: []
  },

  // 15. La casita de Wendy
  {
    name: 'La casita de Wendy',
    email: 'contact@lacasitadewendy.com',
    username: 'lacasitadewendy',
    password: 'LaCasitaDeWendy#2025',
    businessInfo: {
      businessName: 'La casita de Wendy',
      businessType: 'E-commerce / Tienda Online',
      experienceLevel: 'Intermedio'
    },
    sessions: [],
    challenges: [],
    tools: {},
    preferredCategories: []
  },

  // 16-30: Continue with remaining clients...
  // TODO: Add remaining 15 clients following the same pattern
];
