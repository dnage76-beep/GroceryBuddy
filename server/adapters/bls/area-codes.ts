// Maps ZIP code prefixes to BLS metropolitan area codes.
//
// BLS Average Price data is published for ~30 metro areas plus a national
// average (0000). We map the first 3 digits of a US ZIP code to the nearest
// BLS metro area. If no match, fall back to national average.
//
// Area codes from: https://download.bls.gov/pub/time.series/ap/ap.area

// ZIP prefix (3 digits) -> BLS area code
const ZIP_PREFIX_TO_AREA: Record<string, string> = {
  // New York-Newark-Jersey City (A101)
  '100': 'A101', '101': 'A101', '102': 'A101', '103': 'A101', '104': 'A101',
  '105': 'A101', '106': 'A101', '107': 'A101', '108': 'A101', '109': 'A101',
  '110': 'A101', '111': 'A101', '112': 'A101', '113': 'A101', '114': 'A101',
  '070': 'A101', '071': 'A101', '072': 'A101', '073': 'A101', '074': 'A101',

  // Chicago-Naperville-Elgin (A104)
  '600': 'A104', '601': 'A104', '602': 'A104', '603': 'A104', '604': 'A104',
  '605': 'A104', '606': 'A104', '607': 'A104', '608': 'A104', '609': 'A104',

  // Los Angeles-Long Beach-Anaheim (A421)
  '900': 'A421', '901': 'A421', '902': 'A421', '903': 'A421', '904': 'A421',
  '905': 'A421', '906': 'A421', '907': 'A421', '908': 'A421', '910': 'A421',
  '911': 'A421', '912': 'A421', '913': 'A421', '914': 'A421', '917': 'A421',
  '918': 'A421',

  // San Francisco-Oakland-Berkeley (A422)
  '940': 'A422', '941': 'A422', '943': 'A422', '944': 'A422', '945': 'A422',
  '946': 'A422', '947': 'A422', '948': 'A422', '949': 'A422', '950': 'A422',
  '951': 'A422',

  // San Diego-Chula Vista-Carlsbad (A425)
  '919': 'A425', '920': 'A425', '921': 'A425',

  // Houston-The Woodlands-Sugar Land (A318)
  '770': 'A318', '771': 'A318', '772': 'A318', '773': 'A318', '774': 'A318',
  '775': 'A318',

  // Dallas-Fort Worth-Arlington (A316)
  '750': 'A316', '751': 'A316', '752': 'A316', '753': 'A316', '760': 'A316',
  '761': 'A316', '762': 'A316',

  // Philadelphia-Camden-Wilmington (A102)
  '190': 'A102', '191': 'A102', '192': 'A102', '193': 'A102', '194': 'A102',
  '080': 'A102', '081': 'A102', '197': 'A102', '198': 'A102',

  // Washington-Arlington-Alexandria (A311)
  '200': 'A311', '201': 'A311', '202': 'A311', '203': 'A311', '204': 'A311',
  '205': 'A311', '206': 'A311', '207': 'A311', '220': 'A311', '221': 'A311',
  '222': 'A311', '223': 'A311',

  // Miami-Fort Lauderdale-Pompano Beach (A320)
  '330': 'A320', '331': 'A320', '332': 'A320', '333': 'A320', '334': 'A320',

  // Atlanta-Sandy Springs-Alpharetta (A319)
  '300': 'A319', '301': 'A319', '302': 'A319', '303': 'A319', '304': 'A319',
  '305': 'A319', '306': 'A319', '310': 'A319', '311': 'A319', '312': 'A319',

  // Boston-Cambridge-Newton (A103)
  '010': 'A103', '011': 'A103', '012': 'A103', '013': 'A103', '014': 'A103',
  '015': 'A103', '016': 'A103', '017': 'A103', '018': 'A103', '019': 'A103',
  '020': 'A103', '021': 'A103', '022': 'A103', '023': 'A103', '024': 'A103',

  // Detroit-Warren-Dearborn (A208)
  '480': 'A208', '481': 'A208', '482': 'A208', '483': 'A208', '484': 'A208',

  // Seattle-Tacoma-Bellevue (A423)
  '980': 'A423', '981': 'A423', '982': 'A423', '983': 'A423', '984': 'A423',

  // Minneapolis-St Paul-Bloomington (A211)
  '550': 'A211', '551': 'A211', '553': 'A211', '554': 'A211', '555': 'A211',

  // Denver-Aurora-Lakewood (A433)
  '800': 'A433', '801': 'A433', '802': 'A433', '803': 'A433', '804': 'A433',
  '805': 'A433',

  // Phoenix-Mesa-Chandler (A429)
  '850': 'A429', '851': 'A429', '852': 'A429', '853': 'A429',

  // St. Louis (A209)
  '630': 'A209', '631': 'A209', '633': 'A209', '620': 'A209',

  // Baltimore-Columbia-Towson (A309)
  '210': 'A309', '211': 'A309', '212': 'A309',

  // Tampa-St Petersburg-Clearwater (A321)
  '335': 'A321', '336': 'A321', '337': 'A321', '338': 'A321',

  // Pittsburgh (A210)
  '150': 'A210', '151': 'A210', '152': 'A210', '153': 'A210', '154': 'A210',

  // Cleveland-Elyria (A210) -- shares with Pittsburgh area in BLS
  '440': 'A210', '441': 'A210', '442': 'A210', '443': 'A210', '444': 'A210',

  // Portland-Vancouver-Hillsboro (A424)
  '970': 'A424', '971': 'A424', '972': 'A424', '973': 'A424',

  // Cincinnati (A212)
  '450': 'A212', '451': 'A212', '452': 'A212',

  // Milwaukee-Waukesha (A213)
  '530': 'A213', '531': 'A213', '532': 'A213', '534': 'A213',

  // Anchorage (A426)
  '995': 'A426', '996': 'A426', '997': 'A426', '998': 'A426', '999': 'A426',

  // Honolulu (A427)
  '967': 'A427', '968': 'A427',
};

// National average fallback
const NATIONAL_AREA = '0000';

/**
 * Resolve a US ZIP code to a BLS area code.
 * Returns the metro area code if the ZIP prefix matches, otherwise national average.
 */
export function zipToAreaCode(zip: string): string {
  const prefix = zip.slice(0, 3);
  return ZIP_PREFIX_TO_AREA[prefix] ?? NATIONAL_AREA;
}

/**
 * Get a human-readable label for the area code.
 */
export function areaLabel(areaCode: string): string {
  return AREA_LABELS[areaCode] ?? 'National Average';
}

const AREA_LABELS: Record<string, string> = {
  '0000': 'National Average',
  'A101': 'New York-Newark-Jersey City',
  'A102': 'Philadelphia-Camden-Wilmington',
  'A103': 'Boston-Cambridge-Newton',
  'A104': 'Chicago-Naperville-Elgin',
  'A208': 'Detroit-Warren-Dearborn',
  'A209': 'St. Louis',
  'A210': 'Pittsburgh / Cleveland',
  'A211': 'Minneapolis-St Paul-Bloomington',
  'A212': 'Cincinnati',
  'A213': 'Milwaukee-Waukesha',
  'A309': 'Baltimore-Columbia-Towson',
  'A311': 'Washington-Arlington-Alexandria',
  'A316': 'Dallas-Fort Worth-Arlington',
  'A318': 'Houston-The Woodlands-Sugar Land',
  'A319': 'Atlanta-Sandy Springs-Alpharetta',
  'A320': 'Miami-Fort Lauderdale-Pompano Beach',
  'A321': 'Tampa-St Petersburg-Clearwater',
  'A421': 'Los Angeles-Long Beach-Anaheim',
  'A422': 'San Francisco-Oakland-Berkeley',
  'A423': 'Seattle-Tacoma-Bellevue',
  'A424': 'Portland-Vancouver-Hillsboro',
  'A425': 'San Diego-Chula Vista-Carlsbad',
  'A426': 'Anchorage',
  'A427': 'Honolulu',
  'A429': 'Phoenix-Mesa-Chandler',
  'A433': 'Denver-Aurora-Lakewood',
};
