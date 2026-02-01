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
  
  // Vegetation
  trees: 'Trees',
  forests: 'Forest',
  grass_areas: 'Grassland',
  shrubs: 'Shrubs',
  agriculture_fields: 'Farmland',
  gardens: 'Gardens',
  crops: 'Crops',
  mangrove_trees: 'Mangroves',
  palm_trees: 'Palm Trees',
  vegetation: 'Vegetation',
  
  // Wildlife
  animals: 'Animals',
  birds: 'Birds',
  fish: 'Fish',
  marine_life: 'Marine Life',
  insects: 'Insects',
  elephants: 'Elephants',
  deer: 'Deer',
  lions: 'Lions',
  tigers: 'Tigers',
  monkeys: 'Monkeys',
  
  // Buildings & Structures
  buildings: 'Buildings',
  houses: 'Houses',
  skyscrapers: 'High-rise Buildings',
  temples: 'Temples',
  churches: 'Churches',
  mosques: 'Mosques',
  monuments: 'Monuments',
  towers: 'Towers',
  bridges: 'Bridges',
  dams: 'Dams',
  construction_sites: 'Construction Sites',
  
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
  
  // People
  people: 'People',
  person: 'Person',
  crowds: 'Crowds',
  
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
  'Nature': ['trees', 'forests', 'grass_areas', 'shrubs', 'mountains', 'hills', 'valleys', 'rocks', 'vegetation'],
  'Water': ['ocean', 'rivers', 'lakes', 'ponds', 'streams', 'waterfalls', 'beaches', 'coastal_lines', 'water_bodies'],
  'Wildlife': ['animals', 'birds', 'fish', 'marine_life', 'insects', 'elephants', 'deer', 'lions', 'tigers', 'monkeys'],
  'Buildings': ['buildings', 'houses', 'skyscrapers', 'temples', 'churches', 'mosques', 'monuments', 'towers', 'bridges', 'dams', 'construction_sites'],
  'Infrastructure': ['roads', 'highways', 'traffic_lights', 'street_lights', 'power_lines', 'railway_tracks', 'parking_lots', 'sidewalks', 'fences'],
  'Vehicles': ['cars', 'trucks', 'buses', 'motorcycles', 'bicycles', 'boats', 'ships', 'airplanes', 'trains', 'helicopters', 'vehicles'],
  'People': ['people', 'person', 'crowds'],
  'Farmland': ['agriculture_fields', 'gardens', 'crops'],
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
  detectedObjects: Record<string, { count: number; confidence: number; types?: string[] }>
): GroupedDetection[] {
  const groups: Record<string, GroupedDetection> = {};
  
  for (const [name, data] of Object.entries(detectedObjects)) {
    if (!data || data.count <= 0) continue;
    
    const group = getCategoryGroup(name);
    
    if (!groups[group]) {
      groups[group] = {
        group,
        items: [],
        totalCount: 0,
      };
    }
    
    groups[group].items.push({
      name,
      displayName: getFriendlyName(name),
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
  detectedObjects: Record<string, { count: number; confidence: number; types?: string[] }>
): string {
  const groups = groupDetections(detectedObjects);
  
  if (groups.length === 0) {
    return 'No objects detected with high confidence.';
  }
  
  const summaryParts: string[] = [];
  
  for (const group of groups.slice(0, 4)) { // Top 4 groups
    const topItems = group.items.slice(0, 2);
    const itemDescriptions = topItems.map(item => {
      if (item.count === 1) {
        return item.displayName.toLowerCase();
      }
      return `${item.count} ${item.displayName.toLowerCase()}`;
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
