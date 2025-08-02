/**
 * Vietnam Administrative Locations Dataset - Post 2025 Reform
 * 
 * Based on the major administrative reform that took effect July 1, 2025:
 * - Reduced from 63 to 34 provincial-level units
 * - Eliminated district level in major cities  
 * - New two-tier system: Province/City → Ward/Commune
 * 
 * Data sources:
 * - National Assembly Resolution June 12, 2025
 * - General Statistics Office of Vietnam
 * - Official government announcements
 */

import { LocationOption } from '../types/sport';

// 6 Centrally-Run Cities (Thành phố trực thuộc Trung ương)
export const CENTRALLY_RUN_CITIES: LocationOption[] = [
  {
    id: 'VN-HN',
    name: 'Hà Nội',
    type: 'city',
    searchTerms: ['hanoi', 'ha noi', 'thủ đô', 'thu do', 'capital']
  },
  {
    id: 'VN-HCM',
    name: 'Thành phố Hồ Chí Minh',
    type: 'city', 
    searchTerms: ['ho chi minh', 'hcmc', 'saigon', 'sai gon', 'tphcm']
  },
  {
    id: 'VN-HP',
    name: 'Hải Phòng',
    type: 'city',
    searchTerms: ['hai phong', 'haiphong']
  },
  {
    id: 'VN-DN',
    name: 'Đà Nẵng', 
    type: 'city',
    searchTerms: ['da nang', 'danang']
  },
  {
    id: 'VN-CT',
    name: 'Cần Thơ',
    type: 'city',
    searchTerms: ['can tho', 'cantho', 'mekong']
  },
  {
    id: 'VN-HUE',
    name: 'Huế',
    type: 'city', 
    searchTerms: ['hue', 'imperial', 'hoàng cung']
  }
];

// 28 Provinces (Tỉnh) - Post Reform
export const PROVINCES: LocationOption[] = [
  // Northern Region (15 units total, 13 provinces)
  {
    id: 'VN-LC',
    name: 'Lai Châu',
    type: 'province',
    searchTerms: ['lai chau']
  },
  {
    id: 'VN-DB',
    name: 'Điện Biên',
    type: 'province',
    searchTerms: ['dien bien', 'điện biên phủ']
  },
  {
    id: 'VN-SL',
    name: 'Sơn La',
    type: 'province', 
    searchTerms: ['son la']
  },
  {
    id: 'VN-LS',
    name: 'Lạng Sơn',
    type: 'province',
    searchTerms: ['lang son', 'dong dang']
  },
  {
    id: 'VN-QN-NORTH',
    name: 'Quảng Ninh',
    type: 'province',
    searchTerms: ['quang ninh', 'ha long', 'halong', 'coal']
  },
  {
    id: 'VN-TH',
    name: 'Thanh Hóa',
    type: 'province',
    searchTerms: ['thanh hoa', 'thanh hoa city']
  },
  {
    id: 'VN-NA',
    name: 'Nghệ An',
    type: 'province',
    searchTerms: ['nghe an', 'vinh', 'vinh city']
  },
  {
    id: 'VN-HT',
    name: 'Hà Tĩnh',
    type: 'province',
    searchTerms: ['ha tinh', 'ha tinh city']
  },
  {
    id: 'VN-CB',
    name: 'Cao Bằng',
    type: 'province',
    searchTerms: ['cao bang', 'ban gioc']
  },
  {
    id: 'VN-TQ',
    name: 'Tuyên Quang',
    type: 'province',
    searchTerms: ['tuyen quang']
  },
  {
    id: 'VN-LAO',
    name: 'Lào Cai',
    type: 'province',
    searchTerms: ['lao cai', 'sapa', 'sa pa', 'fansipan']
  },
  {
    id: 'VN-TN',
    name: 'Thái Nguyên',
    type: 'province',
    searchTerms: ['thai nguyen', 'tea']
  },
  {
    id: 'VN-PT',
    name: 'Phú Thọ',
    type: 'province',
    searchTerms: ['phu tho', 'hung temple']
  },
  {
    id: 'VN-BN',
    name: 'Bắc Ninh',
    type: 'province',
    searchTerms: ['bac ninh', 'quan ho']
  },
  {
    id: 'VN-HY',
    name: 'Hưng Yên',
    type: 'province',
    searchTerms: ['hung yen']
  },
  {
    id: 'VN-NB',
    name: 'Ninh Bình',
    type: 'province',
    searchTerms: ['ninh binh', 'tam coc', 'trang an']
  },

  // Central Region (9 provinces, 2 cities covered above)
  {
    id: 'VN-QT',
    name: 'Quảng Trị',
    type: 'province',
    searchTerms: ['quang tri', 'dong ha', 'dmz']
  },
  {
    id: 'VN-QNG',
    name: 'Quảng Ngãi',
    type: 'province',
    searchTerms: ['quang ngai', 'my lai']
  },
  {
    id: 'VN-GL',
    name: 'Gia Lai',
    type: 'province',
    searchTerms: ['gia lai', 'pleiku', 'central highlands']
  },
  {
    id: 'VN-KH',
    name: 'Khánh Hòa',
    type: 'province',
    searchTerms: ['khanh hoa', 'nha trang', 'cam ranh']
  },
  {
    id: 'VN-LD',
    name: 'Lâm Đồng',
    type: 'province',
    searchTerms: ['lam dong', 'da lat', 'dalat', 'highlands']
  },
  {
    id: 'VN-DL',
    name: 'Đắk Lắk',
    type: 'province',
    searchTerms: ['dak lak', 'buon ma thuot', 'coffee']
  },

  // Southern Region (6 provinces, 2 cities covered above)
  {
    id: 'VN-DNI',
    name: 'Đồng Nai',
    type: 'province',
    searchTerms: ['dong nai', 'bien hoa', 'long thanh']
  },
  {
    id: 'VN-TN-SOUTH',
    name: 'Tây Ninh',
    type: 'province',
    searchTerms: ['tay ninh', 'cao dai', 'black lady mountain']
  },
  {
    id: 'VN-VL',
    name: 'Vĩnh Long',
    type: 'province',
    searchTerms: ['vinh long', 'mekong delta']
  },
  {
    id: 'VN-DT',
    name: 'Đồng Tháp',
    type: 'province',
    searchTerms: ['dong thap', 'cao lanh', 'lotus']
  },
  {
    id: 'VN-CM',
    name: 'Cà Mau',
    type: 'province',
    searchTerms: ['ca mau', 'southernmost', 'u minh']
  },
  {
    id: 'VN-AG',
    name: 'An Giang',
    type: 'province',
    searchTerms: ['an giang', 'chau doc', 'sam mountain']
  }
];

// Major Wards/Districts for Key Cities (Post-Reform)
export const HANOI_WARDS: LocationOption[] = [
  // Central Hanoi - Major areas that remain recognizable post-reform
  { id: 'VN-HN-HK', name: 'Hoàn Kiếm', parentId: 'VN-HN', type: 'ward', searchTerms: ['hoan kiem', 'old quarter', 'lake'] },
  { id: 'VN-HN-BD', name: 'Ba Đình', parentId: 'VN-HN', type: 'ward', searchTerms: ['ba dinh', 'ho chi minh mausoleum'] },
  { id: 'VN-HN-DD', name: 'Đống Đa', parentId: 'VN-HN', type: 'ward', searchTerms: ['dong da'] },
  { id: 'VN-HN-TH', name: 'Tây Hồ', parentId: 'VN-HN', type: 'ward', searchTerms: ['tay ho', 'west lake'] },
  { id: 'VN-HN-CG', name: 'Cầu Giấy', parentId: 'VN-HN', type: 'ward', searchTerms: ['cau giay'] },
  { id: 'VN-HN-TX', name: 'Thanh Xuân', parentId: 'VN-HN', type: 'ward', searchTerms: ['thanh xuan'] },
  { id: 'VN-HN-HBT', name: 'Hai Bà Trưng', parentId: 'VN-HN', type: 'ward', searchTerms: ['hai ba trung'] },
  { id: 'VN-HN-LB', name: 'Long Biên', parentId: 'VN-HN', type: 'ward', searchTerms: ['long bien'] },
  { id: 'VN-HN-HD', name: 'Hà Đông', parentId: 'VN-HN', type: 'ward', searchTerms: ['ha dong'] },
  { id: 'VN-HN-HM', name: 'Hoàng Mai', parentId: 'VN-HN', type: 'ward', searchTerms: ['hoang mai'] },
  { id: 'VN-HN-BTL', name: 'Bắc Từ Liêm', parentId: 'VN-HN', type: 'ward', searchTerms: ['bac tu liem'] },
  { id: 'VN-HN-NTL', name: 'Nam Từ Liêm', parentId: 'VN-HN', type: 'ward', searchTerms: ['nam tu liem'] }
];

// HCMC Areas/Districts (Post-Reform - Major recognizable areas people actually use)
export const HCMC_WARDS: LocationOption[] = [
  // District 1 - Central Business District
  { id: 'VN-HCM-D1', name: 'District 1', parentId: 'VN-HCM', type: 'ward', searchTerms: ['district 1', 'quan 1', 'ben thanh', 'dong khoi', 'nguyen hue', 'central', 'downtown', 'saigon square'] },
  
  // District 2 - Expat/International Area (now part of Thu Duc City)
  { id: 'VN-HCM-D2', name: 'District 2', parentId: 'VN-HCM', type: 'ward', searchTerms: ['district 2', 'quan 2', 'thao dien', 'an phu', 'expat', 'international', 'riverside'] },
  
  // District 3 - Residential/Commercial
  { id: 'VN-HCM-D3', name: 'District 3', parentId: 'VN-HCM', type: 'ward', searchTerms: ['district 3', 'quan 3', 'vo thi sau', 'nam ky khoi nghia'] },
  
  // District 4 - Island District
  { id: 'VN-HCM-D4', name: 'District 4', parentId: 'VN-HCM', type: 'ward', searchTerms: ['district 4', 'quan 4', 'vinh hoi', 'khanh hoi', 'island'] },
  
  // District 5 - Chinatown
  { id: 'VN-HCM-D5', name: 'District 5 (Cholon)', parentId: 'VN-HCM', type: 'ward', searchTerms: ['district 5', 'quan 5', 'cholon', 'cho lon', 'chinatown', 'chinese', 'an dong'] },
  
  // District 6 - Industrial/Residential
  { id: 'VN-HCM-D6', name: 'District 6', parentId: 'VN-HCM', type: 'ward', searchTerms: ['district 6', 'quan 6', 'binh hung hoa'] },
  
  // District 7 - Modern Residential (Phu My Hung)
  { id: 'VN-HCM-D7', name: 'District 7 (Phu My Hung)', parentId: 'VN-HCM', type: 'ward', searchTerms: ['district 7', 'quan 7', 'phu my hung', 'phu thuan', 'tan phong', 'modern', 'expat', 'international school', 'crescent mall'] },
  
  // District 8 - Residential
  { id: 'VN-HCM-D8', name: 'District 8', parentId: 'VN-HCM', type: 'ward', searchTerms: ['district 8', 'quan 8'] },
  
  // District 9 - Tech Hub (now part of Thu Duc City)
  { id: 'VN-HCM-D9', name: 'District 9', parentId: 'VN-HCM', type: 'ward', searchTerms: ['district 9', 'quan 9', 'tech park', 'technology', 'long thanh my', 'phuoc long'] },
  
  // District 10 - Central Residential
  { id: 'VN-HCM-D10', name: 'District 10', parentId: 'VN-HCM', type: 'ward', searchTerms: ['district 10', 'quan 10', 'suoi tien'] },
  
  // District 11 - Residential/Commercial
  { id: 'VN-HCM-D11', name: 'District 11', parentId: 'VN-HCM', type: 'ward', searchTerms: ['district 11', 'quan 11', 'dam sen'] },
  
  // District 12 - Outer District
  { id: 'VN-HCM-D12', name: 'District 12', parentId: 'VN-HCM', type: 'ward', searchTerms: ['district 12', 'quan 12', 'go vap border'] },

  // Thu Duc City (Former Districts 2, 9, Thu Duc)
  { id: 'VN-HCM-TDC', name: 'Thu Duc City', parentId: 'VN-HCM', type: 'ward', searchTerms: ['thu duc city', 'thanh pho thu duc', 'thu duc', 'district 2', 'district 9', 'tech hub', 'innovation'] },

  // Binh Thanh District
  { id: 'VN-HCM-BT', name: 'Binh Thanh District', parentId: 'VN-HCM', type: 'ward', searchTerms: ['binh thanh', 'quan binh thanh', 'van thanh', 'bach dang wharf'] },
  
  // Phu Nhuan District
  { id: 'VN-HCM-PN', name: 'Phu Nhuan District', parentId: 'VN-HCM', type: 'ward', searchTerms: ['phu nhuan', 'quan phu nhuan', 'cong hoa'] },

  // Go Vap District
  { id: 'VN-HCM-GV', name: 'Go Vap District', parentId: 'VN-HCM', type: 'ward', searchTerms: ['go vap', 'quan go vap', 'le duc tho'] },

  // Tan Binh District (Airport Area)
  { id: 'VN-HCM-TB', name: 'Tan Binh District (Airport)', parentId: 'VN-HCM', type: 'ward', searchTerms: ['tan binh', 'quan tan binh', 'airport', 'tan son nhat', 'tsg airport', 'ward 2', 'ward 4'] },

  // Tan Phu District
  { id: 'VN-HCM-TP', name: 'Tan Phu District', parentId: 'VN-HCM', type: 'ward', searchTerms: ['tan phu', 'quan tan phu', 'dam sen park'] },

  // Outer Districts/Counties
  { id: 'VN-HCM-BC', name: 'Binh Chanh District', parentId: 'VN-HCM', type: 'ward', searchTerms: ['binh chanh', 'huyen binh chanh', 'tan tuc', 'binh hung'] },
  { id: 'VN-HCM-HM', name: 'Hoc Mon District', parentId: 'VN-HCM', type: 'ward', searchTerms: ['hoc mon', 'huyen hoc mon'] },
  { id: 'VN-HCM-CC', name: 'Cu Chi District', parentId: 'VN-HCM', type: 'ward', searchTerms: ['cu chi', 'huyen cu chi', 'tunnels', 'cu chi tunnels'] },
  { id: 'VN-HCM-NB', name: 'Nha Be District', parentId: 'VN-HCM', type: 'ward', searchTerms: ['nha be', 'huyen nha be', 'phuoc kien'] },
  { id: 'VN-HCM-CG', name: 'Can Gio District', parentId: 'VN-HCM', type: 'ward', searchTerms: ['can gio', 'huyen can gio', 'mangrove', 'eco tourism'] },

  // Popular Areas/Neighborhoods (Additional searchable locations)
  { id: 'VN-HCM-PMH', name: 'Phu My Hung', parentId: 'VN-HCM', type: 'ward', searchTerms: ['phu my hung', 'pmh', 'district 7', 'new urban area', 'crescent mall', 'lotte mart'] },
  { id: 'VN-HCM-TDIEN', name: 'Thao Dien', parentId: 'VN-HCM', type: 'ward', searchTerms: ['thao dien', 'district 2', 'expat area', 'riverside', 'international'] },
  { id: 'VN-HCM-AP', name: 'An Phu', parentId: 'VN-HCM', type: 'ward', searchTerms: ['an phu', 'district 2', 'metro', 'saigon river'] },
  { id: 'VN-HCM-LANDMARK', name: 'Landmark 81 Area', parentId: 'VN-HCM', type: 'ward', searchTerms: ['landmark 81', 'landmark', 'vinhomes central park', 'binh thanh', 'tallest building'] }
];

// Other Major Cities Wards
export const DA_NANG_WARDS: LocationOption[] = [
  { id: 'VN-DN-HC', name: 'Hải Châu', parentId: 'VN-DN', type: 'ward', searchTerms: ['hai chau', 'center'] },
  { id: 'VN-DN-TK', name: 'Thanh Khê', parentId: 'VN-DN', type: 'ward', searchTerms: ['thanh khe'] },
  { id: 'VN-DN-SK', name: 'Sơn Trà', parentId: 'VN-DN', type: 'ward', searchTerms: ['son tra', 'monkey mountain'] },
  { id: 'VN-DN-NH', name: 'Ngũ Hành Sơn', parentId: 'VN-DN', type: 'ward', searchTerms: ['ngu hanh son', 'marble mountains'] },
  { id: 'VN-DN-LC2', name: 'Liên Chiểu', parentId: 'VN-DN', type: 'ward', searchTerms: ['lien chieu'] },
  { id: 'VN-DN-CF', name: 'Cẩm Lệ', parentId: 'VN-DN', type: 'ward', searchTerms: ['cam le'] }
];

export const HAI_PHONG_WARDS: LocationOption[] = [
  { id: 'VN-HP-HK2', name: 'Hồng Bàng', parentId: 'VN-HP', type: 'ward', searchTerms: ['hong bang'] },
  { id: 'VN-HP-NQ', name: 'Ngô Quyền', parentId: 'VN-HP', type: 'ward', searchTerms: ['ngo quyen'] },
  { id: 'VN-HP-LC3', name: 'Lê Chân', parentId: 'VN-HP', type: 'ward', searchTerms: ['le chan'] },
  { id: 'VN-HP-HP', name: 'Hải An', parentId: 'VN-HP', type: 'ward', searchTerms: ['hai an'] },
  { id: 'VN-HP-KA', name: 'Kiến An', parentId: 'VN-HP', type: 'ward', searchTerms: ['kien an'] },
  { id: 'VN-HP-DD2', name: 'Đồ Sơn', parentId: 'VN-HP', type: 'ward', searchTerms: ['do son', 'beach'] }
];

// Combined dataset
export const VIETNAM_LOCATIONS: LocationOption[] = [
  ...CENTRALLY_RUN_CITIES,
  ...PROVINCES,
  ...HANOI_WARDS,
  ...HCMC_WARDS, 
  ...DA_NANG_WARDS,
  ...HAI_PHONG_WARDS
];

// Search terms mapping for fuzzy search
export const LOCATION_SEARCH_TERMS = VIETNAM_LOCATIONS.reduce((acc, location) => {
  const searchTerms = [
    location.name.toLowerCase(),
    ...location.searchTerms || []
  ];
  
  searchTerms.forEach(term => {
    if (!acc[term]) {
      acc[term] = [];
    }
    acc[term].push(location);
  });
  
  return acc;
}, {} as Record<string, LocationOption[]>);

// Helper functions
export const getLocationById = (id: string): LocationOption | undefined => {
  return VIETNAM_LOCATIONS.find(location => location.id === id);
};

export const getLocationsByType = (type: 'country' | 'city' | 'province' | 'ward'): LocationOption[] => {
  return VIETNAM_LOCATIONS.filter(location => location.type === type);
};

export const getChildLocations = (parentId: string): LocationOption[] => {
  return VIETNAM_LOCATIONS.filter(location => location.parentId === parentId);
};

export const formatLocationDisplay = (location: LocationOption): string => {
  if (location.parentId) {
    const parent = getLocationById(location.parentId);
    return parent ? `${location.name}, ${parent.name}` : location.name;
  }
  return location.name;
};

// Total count: ~34 provinces/cities + ~70 major wards = ~104 locations
// This covers all essential areas while keeping the dataset manageable