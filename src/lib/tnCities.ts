export interface TnCitySeo {
  slug: string;
  name: string;
  tamilName: string;
  tagline: string;
  description: string;
  popularAreas: string[];
  popularDishes: string[];
  keywords: string[];
}

export const TN_CITIES: TnCitySeo[] = [
  {
    slug: 'madurai',
    name: 'Madurai',
    tamilName: 'மதுரை',
    tagline: 'Pre-order pickup, table booking & QR dining across Madurai at direct hotel prices.',
    description:
      'Skip the queue at Madurai’s favorite hotels, cafes, and dessert spots. Pre-order for fresh counter pickup or scan at your table and pay after your meal with zero app markup.',
    popularAreas: ['Kalavasal', 'Anna Nagar', 'KK Nagar', 'Simmakkal', 'SS Colony', 'Bypass Road'],
    popularDishes: ['Mutton Kari Dosa', 'Jigarthanda', 'Madurai Bun Parotta', 'Tiramisu & Desserts', 'Biryani'],
    keywords: [
      'Madurai hotel pre-order pickup',
      'Madurai QR dining',
      'zero commission food pickup Madurai',
      'Kalavasal restaurants online menu',
    ],
  },
  {
    slug: 'chennai',
    name: 'Chennai',
    tamilName: 'சென்னை',
    tagline: 'Order ahead for zero-wait pickup & book tables across Chennai hotels and cafes.',
    description:
      'Avoid inflated delivery app markups in Chennai. Browse direct hotel menus, reserve tables ahead, or scan QR codes at your table across T. Nagar, Anna Nagar, Velachery, and OMR.',
    popularAreas: ['T. Nagar', 'Anna Nagar', 'Velachery', 'Adyar', 'OMR', 'Nungambakkam'],
    popularDishes: ['Filter Coffee & Tiffin', 'Chicken 65 Biryani', 'Chettinad Meals', 'Artisanal Cafes'],
    keywords: [
      'Chennai hotel pickup order',
      'zero markup food ordering Chennai',
      'Chennai restaurant table booking',
      'QR menu ordering Chennai',
    ],
  },
  {
    slug: 'coimbatore',
    name: 'Coimbatore',
    tamilName: 'கோயம்புத்தூர்',
    tagline: 'Direct counter-price pre-orders & QR table dining across Coimbatore.',
    description:
      'Order fresh meals from Coimbatore restaurants and cafes without extra delivery commissions. Reserve tables in RS Puram, Gandhipuram, or Peelamedu and pick up right on time.',
    popularAreas: ['RS Puram', 'Gandhipuram', 'Peelamedu', 'Race Course', 'Saibaba Colony', 'Saravanampatti'],
    popularDishes: ['Kongu Chicken Biryani', 'Ghee Roast & Dosas', 'Arisi Paruppu Sadam', 'Specialty Coffee'],
    keywords: [
      'Coimbatore hotel pre-order',
      'RS Puram cafe table booking',
      'Coimbatore zero commission food pickup',
    ],
  },
  {
    slug: 'trichy',
    name: 'Tiruchirappalli (Trichy)',
    tamilName: 'திருச்சிராப்பள்ளி',
    tagline: 'Fast pickup & contactless QR dine-in across Trichy restaurants.',
    description:
      'Skip waiting lines at busy Trichy hotels near Thillai Nagar, Cantonment, and Srirangam. Pre-order before you reach or scan your table QR for instant kitchen sync.',
    popularAreas: ['Thillai Nagar', 'Cantonment', 'Srirangam', 'Woraiyur', 'KK Nagar'],
    popularDishes: ['South Indian Thali', 'Biryani', 'Parotta & Salna', 'Filter Coffee'],
    keywords: ['Trichy food pickup online', 'Thillai Nagar hotel table booking', 'Trichy QR dining'],
  },
  {
    slug: 'salem',
    name: 'Salem',
    tamilName: 'சேலம்',
    tagline: 'Order directly from Salem hotels & cafes with zero extra fees.',
    description:
      'Pre-order for counter pickup or book your dine-in table across Salem’s Fairlands, Five Roads, and Hasthampatti at exact menu prices.',
    popularAreas: ['Fairlands', 'Five Roads', 'Hasthampatti', 'Alagapuram', 'Gugai'],
    popularDishes: ['Salem Thattuvadai', 'Mutton Biryani', 'Kothu Parotta', 'Tiffin Meals'],
    keywords: ['Salem hotel pickup', 'Five Roads Salem restaurants', 'Salem table booking'],
  },
  {
    slug: 'tirunelveli',
    name: 'Tirunelveli',
    tamilName: 'திருநெல்வேலி',
    tagline: 'Skip queues and pay exact counter prices at Tirunelveli hotels.',
    description:
      'Order ahead for pickup or dine-in at Tirunelveli and Palayamkottai restaurants. Live kitchen prep timer lets you walk in right when your order is ready.',
    popularAreas: ['Palayamkottai', 'Vannarpettai', 'Tirunelveli Town', 'Junction', 'Melapalayam'],
    popularDishes: ['Tirunelveli Halwa', 'Sodhi & Idiappam', 'Nellai Biryani', 'Veg Meals'],
    keywords: ['Tirunelveli hotel pre-order', 'Palayamkottai food pickup', 'Nellai QR menu'],
  },
  {
    slug: 'erode',
    name: 'Erode',
    tamilName: 'ஈரோடு',
    tagline: 'Zero-markup pre-order pickup & QR table ordering in Erode.',
    description:
      'Enjoy direct hotel prices across Perundurai Road, Brough Road, and Thindal in Erode. Reserve tables or pick up fresh without waiting.',
    popularAreas: ['Perundurai Road', 'Brough Road', 'Thindal', 'Sampath Nagar'],
    popularDishes: ['Pallipalayam Chicken', 'Kongu Meals', 'Dosa & Chutney', 'Quick Bites'],
    keywords: ['Erode hotel pickup', 'Erode restaurant QR ordering', 'Perundurai Road cafes'],
  },
  {
    slug: 'thanjavur',
    name: 'Thanjavur',
    tamilName: 'தஞ்சாவூர்',
    tagline: 'Direct hotel-price dining & pickup across Thanjavur.',
    description:
      'Pre-order ahead for pickup or scan at your table across Medical College Road and Old Bus Stand in Thanjavur with zero extra app fees.',
    popularAreas: ['Medical College Road', 'Membalam', 'New Bus Stand', 'Gandhiji Road'],
    popularDishes: ['Thanjavur Vegetarian Meals', 'Kumbakonam Degree Coffee', 'Biryani'],
    keywords: ['Thanjavur hotel pickup', 'Thanjavur dine in QR menu'],
  },
  {
    slug: 'vellore',
    name: 'Vellore',
    tamilName: 'வேலூர்',
    tagline: 'Fast pickup & table booking across Vellore & Katpadi.',
    description:
      'Perfect for students, families, and travelers in Vellore & Katpadi. Pre-order food before arriving or book a table with instant kitchen updates.',
    popularAreas: ['Katpadi', 'Gandhi Nagar', 'Sathuvachari', 'CMC Road'],
    popularDishes: ['Ambur Star Biryani', 'Tandoori & Grills', 'South Indian Tiffin'],
    keywords: ['Vellore hotel pre-order', 'Katpadi restaurant pickup', 'Vellore table booking'],
  },
  {
    slug: 'dindigul',
    name: 'Dindigul',
    tamilName: 'திண்டுக்கல்',
    tagline: 'Skip the biryani queue — pre-order pickup & QR dine-in in Dindigul.',
    description:
      'Order Dindigul’s iconic biryanis and meals ahead for counter pickup or scan at your table and pay after you finish.',
    popularAreas: ['Salai Road', 'AMC Road', 'Bus Stand', 'Nagal Nagar'],
    popularDishes: ['Dindigul Seeraga Samba Biryani', 'Mutton Chukka', 'Parotta'],
    keywords: ['Dindigul biryani pre-order', 'Dindigul hotel pickup'],
  },
  {
    slug: 'thoothukudi',
    name: 'Thoothukudi',
    tamilName: 'தூத்துக்குடி',
    tagline: 'Direct counter-price pre-orders & QR dining in Thoothukudi.',
    description:
      'Skip counter lines across WGC Road, Bryant Nagar, and Millerpuram in Thoothukudi with live kitchen prep timers.',
    popularAreas: ['WGC Road', 'Bryant Nagar', 'Millerpuram', 'Palayamkottai Road'],
    popularDishes: ['Thoothukudi Macaroons', 'Seafood & Parotta', 'Biryani'],
    keywords: ['Thoothukudi food pickup', 'Tuticorin hotel QR menu'],
  },
  {
    slug: 'nagercoil',
    name: 'Nagercoil',
    tamilName: 'நாகர்கோவில்',
    tagline: 'Order ahead for pickup & table booking across Nagercoil & Kanyakumari.',
    description:
      'Enjoy zero-commission food pre-ordering and contactless QR dine-in across Vadasery, Chettikulam, and Tower Junction in Nagercoil.',
    popularAreas: ['Vadasery', 'Chettikulam', 'Tower Junction', 'Asaripallam'],
    popularDishes: ['Nanjil Fish Curry', 'Puttu & Kadala', 'Kothu Parotta'],
    keywords: ['Nagercoil hotel pickup', 'Kanyakumari restaurant pre-order'],
  },
];

export function getTnCityBySlug(slug: string): TnCitySeo | undefined {
  return TN_CITIES.find((c) => c.slug === slug.toLowerCase());
}
