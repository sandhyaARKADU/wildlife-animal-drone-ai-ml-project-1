/**
 * Name Mapper Utility
 * Converts technical category names to user-friendly display names
 * Groups objects into high-level categories for cleaner presentation
 */

// User-friendly display names for technical categories
export const FRIENDLY_NAMES: Record<string, string> = {
  // Natural Landscape
  sky: 'Sky',
  clouds: 'Clouds',
  mountains: 'Mountains',
  hills: 'Hills',
  valleys: 'Valleys',
  rocks: 'Rocks',
  canyons: 'Canyons',
  volcanoes: 'Volcanoes',
  
  // Water Bodies
  ocean: 'Ocean',
  rivers: 'Rivers',
  lakes: 'Lakes',
  ponds: 'Ponds',
  streams: 'Streams',
  waterfalls: 'Waterfalls',
  coastal_lines: 'Coastline',
  beaches: 'Beaches',
  water_bodies: 'Water Bodies',
  wetlands: 'Wetlands',
  canals: 'Canals',
  coral_reefs: 'Coral Reefs',
  waves: 'Waves',
  marine_structures: 'Marine Structures',
  harbors: 'Harbors',
  lagoons: 'Lagoons',
  estuaries: 'Estuaries',
  
  // Snow & Ice
  snow_areas: 'Snow',
  glaciers: 'Glaciers',
  frozen_water: 'Frozen Water',
  winter_features: 'Winter Features',
  
  // Desert & Arid
  deserts: 'Desert',
  desert_features: 'Desert Features',
  desert_vegetation: 'Desert Vegetation',
  desert_life: 'Desert Wildlife',
  
  // Vegetation
  trees: 'Trees',
  forests: 'Forest',
  grass_areas: 'Grassland',
  shrubs: 'Shrubs',
  flowers: 'Flowers',
  agriculture_fields: 'Farmland',
  orchards: 'Orchards',
  greenhouses: 'Greenhouses',
  gardens: 'Gardens',
  crops: 'Crops',
  mangrove_trees: 'Mangroves',
  palm_trees: 'Palm Trees',
  vegetation: 'Vegetation',
  
  // Agriculture & Farming
  farm_structures: 'Farm Structures',
  livestock_areas: 'Livestock Areas',
  farm_vehicles: 'Farm Vehicles',
  
  // Wildlife (include singular and COCO/LLM species names for correct display)
  animals: 'Animals',
  birds: 'Birds',
  fish: 'Fish',
  marine_life: 'Marine Life',
  insects: 'Insects',
  elephants: 'Elephants',
  elephant: 'Elephant',
  deer: 'Deer',
  lions: 'Lions',
  lion: 'Lion',
  tigers: 'Tigers',
  tiger: 'Tiger',
  monkeys: 'Monkeys',
  monkey: 'Monkey',
  cat: 'Cat',
  cats: 'Cats',
  dog: 'Dog',
  dogs: 'Dogs',
  cow: 'Cow',
  cows: 'Cows',
  horse: 'Horse',
  horses: 'Horses',
  sheep: 'Sheep',
  bear: 'Bear',
  bears: 'Bears',
  zebra: 'Zebra',
  zebras: 'Zebras',
  giraffe: 'Giraffe',
  giraffes: 'Giraffes',
  leopard: 'Leopard',
  leopards: 'Leopards',
  cheetah: 'Cheetah',
  cheetahs: 'Cheetahs',
  wolf: 'Wolf',
  wolves: 'Wolves',
  rhino: 'Rhino',
  rhinoceros: 'Rhinoceros',
  hippo: 'Hippo',
  hippopotamus: 'Hippopotamus',
  crocodile: 'Crocodile',
  alligator: 'Alligator',
  gorilla: 'Gorilla',
  orangutan: 'Orangutan',
  panda: 'Panda',
  fox: 'Fox',
  hyena: 'Hyena',
  jaguar: 'Jaguar',
  buffalo: 'Buffalo',
  bison: 'Bison',
  moose: 'Moose',
  antelope: 'Antelope',
  gazelle: 'Gazelle',
  camel: 'Camel',
  
  // Buildings & Structures
  buildings: 'Buildings',
  houses: 'Houses',
  skyscrapers: 'High-rise Buildings',
  factories: 'Factories',
  warehouses: 'Warehouses',
  stadiums: 'Stadiums',
  temples: 'Temples',
  churches: 'Churches',
  mosques: 'Mosques',
  monuments: 'Monuments',
  landmarks: 'Landmarks',
  towers: 'Towers',
  bridges: 'Bridges',
  dams: 'Dams',
  construction_sites: 'Construction Sites',
  
  // City & Urban
  urban_features: 'City Features',
  city_transport: 'City Transport',
  urban_signage: 'Signs & Billboards',
  city_utilities: 'City Utilities',
  
  // Village & Rural
  village_features: 'Village Features',
  rural_structures: 'Rural Structures',
  rural_utilities: 'Rural Utilities',
  
  // Infrastructure
  roads: 'Roads',
  highways: 'Highways',
  traffic_lights: 'Traffic Signals',
  street_lights: 'Street Lighting',
  power_lines: 'Power Lines',
  railway_tracks: 'Railways',
  parking_lots: 'Parking Areas',
  sidewalks: 'Sidewalks',
  fences: 'Fences',
  
  // Transportation / Vehicles
  cars: 'Cars',
  trucks: 'Trucks',
  buses: 'Buses',
  motorcycles: 'Motorcycles',
  bicycles: 'Bicycles',
  boats: 'Boats',
  ships: 'Ships',
  airplanes: 'Aircraft',
  trains: 'Trains',
  helicopters: 'Helicopters',
  vehicles: 'Vehicles',
  emergency_vehicles: 'Emergency Vehicles',
  construction_vehicles: 'Construction Vehicles',
  traditional_transport: 'Traditional Transport',
  
  // People
  people: 'People',
  person: 'Person',
  crowds: 'Crowds',
  
  // Weather
  weather: 'Weather',
  sky_conditions: 'Sky Conditions',
  
  // Scene Types
  urban: 'Urban Area',
  rural: 'Rural Area',
  forest: 'Forest',
  coastal: 'Coastal Area',
  village: 'Village',
  industrial: 'Industrial Area',
  residential: 'Residential Area',
  commercial: 'Commercial Area',
};

// Category groupings for organized display
export const CATEGORY_GROUPS: Record<string, string[]> = {
  'People': ['people', 'person', 'crowds'],
  'Wildlife': ['animals', 'birds', 'fish', 'marine_life', 'insects', 'desert_life', 'elephants', 'elephant', 'deer', 'lions', 'lion', 'tigers', 'tiger', 'monkeys', 'monkey', 'cat', 'cats', 'dog', 'dogs', 'cow', 'cows', 'horse', 'horses', 'sheep', 'bear', 'bears', 'zebra', 'zebras', 'giraffe', 'giraffes', 'leopard', 'leopards', 'cheetah', 'cheetahs', 'wolf', 'wolves', 'rhino', 'rhinoceros', 'hippo', 'hippopotamus', 'crocodile', 'alligator', 'gorilla', 'orangutan', 'panda', 'fox', 'hyena', 'jaguar', 'buffalo', 'bison', 'moose', 'antelope', 'gazelle', 'camel'],
  'Nature': ['trees', 'forests', 'grass_areas', 'shrubs', 'flowers', 'mountains', 'hills', 'valleys', 'rocks', 'vegetation', 'canyons', 'volcanoes', 'islands', 'cliffs'],
  'Water': ['ocean', 'rivers', 'lakes', 'ponds', 'streams', 'waterfalls', 'beaches', 'coastal_lines', 'water_bodies', 'wetlands', 'canals', 'coral_reefs', 'waves', 'marine_structures', 'harbors', 'lagoons', 'estuaries'],
  'Snow & Ice': ['snow_areas', 'glaciers', 'frozen_water', 'winter_features'],
  'Desert': ['deserts', 'desert_features', 'desert_vegetation'],
  'Buildings': ['buildings', 'houses', 'skyscrapers', 'factories', 'warehouses', 'stadiums', 'temples', 'churches', 'mosques', 'monuments', 'landmarks', 'towers', 'bridges', 'dams', 'construction_sites'],
  'City': ['urban_features', 'city_transport', 'urban_signage', 'city_utilities'],
  'Village': ['village_features', 'rural_structures', 'rural_utilities'],
  'Infrastructure': ['roads', 'highways', 'traffic_lights', 'street_lights', 'power_lines', 'railway_tracks', 'parking_lots', 'sidewalks', 'fences'],
  'Vehicles': ['cars', 'trucks', 'buses', 'motorcycles', 'bicycles', 'boats', 'ships', 'airplanes', 'trains', 'helicopters', 'vehicles', 'emergency_vehicles', 'construction_vehicles', 'farm_vehicles', 'traditional_transport'],
  'Farmland': ['agriculture_fields', 'orchards', 'greenhouses', 'gardens', 'crops', 'farm_structures', 'livestock_areas'],
  'Weather': ['weather', 'sky', 'clouds', 'sky_conditions'],
};

// Icons for category groups (using icon names from Icons.tsx)
export const CATEGORY_ICONS: Record<string, string> = {
  'Nature': 'tree',
  'Water': 'droplet',
  'Wildlife': 'paw',
  'Buildings': 'building',
  'Infrastructure': 'road',
  'Vehicles': 'car',
  'People': 'user',
  'Farmland': 'leaf',
};

/**
 * Get user-friendly display name for a technical category
 */
export function getFriendlyName(technicalName: string): string {
  const normalized = technicalName.toLowerCase().trim();
  
  // Check direct mapping first
  if (FRIENDLY_NAMES[normalized]) {
    return FRIENDLY_NAMES[normalized];
  }
  
  // Fallback: Convert underscores to spaces and capitalize each word
  return normalized
    .replace(/_/g, ' ')
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/**
 * Get the high-level category group for a detection category
 */
export function getCategoryGroup(category: string): string {
  const normalized = category.toLowerCase().trim();
  
  for (const [group, items] of Object.entries(CATEGORY_GROUPS)) {
    if (items.includes(normalized)) {
      return group;
    }
  }
  
  return 'Other';
}

/**
 * Group detected objects by their high-level categories
 */
export interface GroupedDetection {
  group: string;
  items: Array<{
    name: string;
    displayName: string;
    count: number;
    confidence: number;
    types?: string[];
  }>;
  totalCount: number;
}

export function groupDetections(
  detectedObjects: Record<string, unknown>
): GroupedDetection[] {
  const groups: Record<string, GroupedDetection> = {};
  
  for (const [name, rawData] of Object.entries(detectedObjects)) {
    // Normalize: handle arrays, objects, and edge cases
    const data = normalizeDetectedEntry(rawData);
    if (!data || data.count <= 0) continue;
    
    const group = getCategoryGroup(name);
    
    if (!groups[group]) {
      groups[group] = {
        group,
        items: [],
        totalCount: 0,
      };
    }
    
    // Build display name - prefer specific type names over category names
    // e.g., show "Deer" instead of "Animals" when types: ["deer"]
    let displayName = getFriendlyName(name);
    if (data.types && data.types.length > 0) {
      const typeName = data.types[0];
      // Use the specific type name if it's more descriptive than the category
      if (typeName && typeName.toLowerCase() !== name.toLowerCase()) {
        displayName = getFriendlyName(typeName);
      }
    }
    
    groups[group].items.push({
      name,
      displayName,
      count: data.count,
      confidence: data.confidence || 0,
      types: data.types,
    });
    
    groups[group].totalCount += data.count;
  }
  
  // Sort groups by total count (descending)
  return Object.values(groups)
    .sort((a, b) => b.totalCount - a.totalCount)
    .map(group => ({
      ...group,
      items: group.items.sort((a, b) => b.count - a.count),
    }));
}

/**
 * Normalize a detected_objects entry that could be:
 * - An object: {count: 1, confidence: 0.95, types: ["deer"]}
 * - An array: [{count: 1, confidence: 0.95, types: ["deer"]}]
 * - An empty array: []
 * - null/undefined
 */
function normalizeDetectedEntry(
  raw: unknown
): { count: number; confidence: number; types?: string[] } | null {
  if (!raw) return null;
  
  // Already a proper object with count
  if (typeof raw === 'object' && !Array.isArray(raw)) {
    const obj = raw as Record<string, unknown>;
    const count = typeof obj.count === 'number' ? obj.count : 0;
    if (count <= 0) return null;
    return {
      count,
      confidence: typeof obj.confidence === 'number' ? obj.confidence : 0,
      types: Array.isArray(obj.types) ? obj.types as string[] : undefined,
    };
  }
  
  // Array of detection objects - merge them
  if (Array.isArray(raw)) {
    if (raw.length === 0) return null;
    
    let totalCount = 0;
    let maxConfidence = 0;
    const allTypes: string[] = [];
    
    for (const item of raw) {
      if (item && typeof item === 'object') {
        const obj = item as Record<string, unknown>;
        totalCount += typeof obj.count === 'number' ? obj.count : 0;
        const conf = typeof obj.confidence === 'number' ? obj.confidence : 0;
        if (conf > maxConfidence) maxConfidence = conf;
        if (Array.isArray(obj.types)) {
          allTypes.push(...(obj.types as string[]));
        }
      }
    }
    
    if (totalCount <= 0) return null;
    return {
      count: totalCount,
      confidence: maxConfidence,
      types: allTypes.length > 0 ? allTypes : undefined,
    };
  }
  
  return null;
}

/**
 * Format scene type for display
 */
export function formatSceneType(sceneType: string): string {
  const mappings: Record<string, string> = {
    'forest': 'Forest / Woodland',
    'urban': 'Urban / City',
    'rural': 'Rural / Countryside',
    'coastal': 'Coastal / Beach',
    'mountain': 'Mountain / Highland',
    'desert': 'Desert / Arid',
    'wetland': 'Wetland / Marsh',
    'agricultural': 'Agricultural / Farmland',
    'residential': 'Residential Area',
    'commercial': 'Commercial Area',
    'industrial': 'Industrial Area',
    'natural': 'Natural Landscape',
    'mixed': 'Mixed Environment',
  };
  
  const normalized = sceneType.toLowerCase().trim();
  return mappings[normalized] || getFriendlyName(sceneType);
}

/**
 * Format time of day for display
 */
export function formatTimeOfDay(time: string): string {
  const mappings: Record<string, string> = {
    'dawn': 'Dawn / Early Morning',
    'morning': 'Morning',
    'midday': 'Midday',
    'afternoon': 'Afternoon',
    'evening': 'Evening',
    'dusk': 'Dusk / Twilight',
    'night': 'Night',
    'golden_hour': 'Golden Hour',
    'blue_hour': 'Blue Hour',
  };
  
  const normalized = time.toLowerCase().trim();
  return mappings[normalized] || getFriendlyName(time);
}

/**
 * Generate a natural language summary of detected objects
 */
export function generateObjectSummary(
  detectedObjects: Record<string, unknown>
): string {
  const groups = groupDetections(detectedObjects);
  
  if (groups.length === 0) {
    return 'No objects detected with high confidence.';
  }
  
  const summaryParts: string[] = [];
  
  for (const group of groups.slice(0, 5)) { // Top 5 groups
    const topItems = group.items.slice(0, 2);
    const itemDescriptions = topItems.map(item => {
      // Use specific type name for a more natural summary
      // e.g., "a deer" instead of "animals", "5 pine trees" instead of "5 trees"
      let label = item.displayName.toLowerCase();
      if (item.types && item.types.length > 0) {
        label = item.types.map(t => t.toLowerCase()).join(', ');
      }
      if (item.count === 1) {
        // Use "a/an" for singular
        const article = /^[aeiou]/i.test(label) ? 'an' : 'a';
        return `${article} ${label}`;
      }
      return `${item.count} ${label}`;
    });
    
    if (itemDescriptions.length === 1) {
      summaryParts.push(itemDescriptions[0]);
    } else {
      summaryParts.push(itemDescriptions.join(' and '));
    }
  }
  
  if (summaryParts.length === 0) {
    return 'Scene analysis complete.';
  }
  
  if (summaryParts.length === 1) {
    return `Detected ${summaryParts[0]}.`;
  }
  
  const lastPart = summaryParts.pop();
  return `Detected ${summaryParts.join(', ')}, and ${lastPart}.`;
}
