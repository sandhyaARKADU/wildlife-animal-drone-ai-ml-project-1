"""
Gemini Vision Service - Google Gemini-based image analysis (Enhanced v3)
Provides comprehensive scene understanding with universal object detection
Supports generalized image/video analysis including survey and CCTV modes
"""
import os
import json
from typing import Dict, List, Optional
from datetime import datetime


class GeminiVisionService:
    """
    LLM-based image analysis using Google Gemini Vision.
    Provides comprehensive scene understanding and object detection.
    
    Enhanced v3:
    - Comprehensive object detection across 20+ categories
    - Time-of-day and lighting analysis
    - Scene explanation and contextual understanding
    - Anomaly detection for survey/CCTV analysis
    - Support for general, survey, and CCTV analysis modes
    """
    
    def __init__(self, api_key: str = None, model: str = None):
        """
        Initialize Gemini Vision Service.
        
        Args:
            api_key: Gemini API key (defaults to GEMINI_API_KEY env var)
            model: Model name (defaults to GEMINI_MODEL env var or gemini-1.5-flash)
        """
        from google import genai
        from google.genai import types
        
        self.api_key = api_key or os.getenv('GEMINI_API_KEY')
        self.model_name = model or os.getenv('GEMINI_MODEL', 'gemini-1.5-flash')
        
        if not self.api_key:
            raise ValueError("GEMINI_API_KEY not set")
        
        self.client = genai.Client(api_key=self.api_key)
        self.types = types
        
        # Detection schema for structured output
        self.detection_schema = self._build_detection_schema()
    
    def analyze(
        self,
        image_data: bytes,
        min_confidence: float = 0.2,
        sensitivity: str = 'high',
        include_text: bool = True,
        detailed: bool = True,
        analysis_mode: str = 'general',
        enable_anomaly_detection: bool = False
    ) -> Dict:
        """
        Analyze an image for universal object detection.
        
        Args:
            image_data: Raw image bytes
            min_confidence: Minimum confidence threshold
            sensitivity: Detection sensitivity (low, medium, high)
            include_text: Whether to include text/OCR detection
            detailed: Whether to provide detailed descriptions
            analysis_mode: Analysis mode - 'general', 'survey', 'cctv', 'environmental'
            enable_anomaly_detection: Whether to detect anomalies
            
        Returns:
            Dictionary with comprehensive detection results
        """
        # Build prompt based on analysis mode
        prompt = self._build_prompt(
            sensitivity, 
            include_text, 
            detailed, 
            analysis_mode,
            enable_anomaly_detection
        )
        
        # Detect image format
        mime_type = self._detect_mime_type(image_data)
        
        try:
            # Call Gemini API - simplified without complex schema
            response = self.client.models.generate_content(
                model=self.model_name,
                contents=[
                    prompt,
                    self.types.Part.from_bytes(
                        data=image_data,
                        mime_type=mime_type
                    )
                ],
                config=self.types.GenerateContentConfig(
                    response_mime_type="application/json"
                )
            )
            
            # Parse response - handle potential formatting issues
            response_text = response.text.strip()
            # Remove markdown code blocks if present
            if response_text.startswith('```json'):
                response_text = response_text[7:]
            if response_text.startswith('```'):
                response_text = response_text[3:]
            if response_text.endswith('```'):
                response_text = response_text[:-3]
            response_text = response_text.strip()
            
            result = json.loads(response_text)
            
            # Filter bounding boxes by confidence
            filtered_boxes = [
                box for box in result.get('bounding_boxes', [])
                if box.get('confidence', 0) >= min_confidence
            ]
            
            # Calculate objects count from detected_objects
            detected_objects = result.get('detected_objects', {})
            total_from_detected = sum(
                obj.get('count', 0) for obj in detected_objects.values()
                if isinstance(obj, dict)
            )
            
            # Also check high_confidence_counts for backward compatibility
            high_conf_counts = result.get('high_confidence_counts', {})
            total_counted = sum(
                v for v in high_conf_counts.values() 
                if isinstance(v, (int, float))
            )
            
            # Use the higher of: reported count, counted objects, or bounding boxes
            objects_count = max(
                result.get('objects_count', 0),
                total_from_detected,
                total_counted,
                len(filtered_boxes)
            )
            
            return {
                # New generalized fields
                'scene_overview': result.get('scene_overview', result.get('scene_brief', '')),
                'time_of_day': result.get('time_of_day', 'unknown'),
                'lighting_conditions': result.get('lighting_conditions', 'unknown'),
                'scene_explanation': result.get('scene_explanation', result.get('scene_summary', '')),
                'detected_objects': detected_objects,
                'anomalies_detected': result.get('anomalies_detected', []),
                
                # Existing fields for compatibility
                'scene_brief': result.get('scene_brief', result.get('scene_overview', '')),
                'scene_classification': result.get('scene_classification', 'mixed_other'),
                'scene_summary': result.get('scene_summary', result.get('scene_explanation', '')),
                'high_confidence_counts': high_conf_counts,
                'primary_objects': result.get('primary_objects', {}),
                'environment': result.get('environment', {}),
                'notable_features': result.get('notable_features', []),
                'ecological_assessment': result.get('ecological_assessment', ''),
                'confidence': self._compute_confidence(result, filtered_boxes),
                'bounding_boxes': filtered_boxes,
                'detected_categories': result.get('detected_categories', []),
                'objects_count': objects_count,
                'analysis_metadata': {
                    'model': self.model_name,
                    'sensitivity': sensitivity,
                    'mode': 'llm',
                    'analysis_mode': analysis_mode,
                    'anomaly_detection_enabled': enable_anomaly_detection
                },
                'timestamp': datetime.utcnow().isoformat()
            }
            
        except Exception as e:
            raise Exception(f"Gemini analysis error: {e}")
    
    @staticmethod
    def _compute_confidence(result: dict, bounding_boxes: list) -> float:
        """
        Derive a confidence value from the LLM result. Uses, in order of
        preference: the explicit 'confidence' field, the average bounding-box
        confidence, or a heuristic based on detection richness.
        """
        explicit = result.get('confidence')
        if isinstance(explicit, (int, float)) and explicit > 0:
            return float(explicit)

        if bounding_boxes:
            box_confs = [b.get('confidence', 0) for b in bounding_boxes if isinstance(b.get('confidence'), (int, float))]
            if box_confs:
                return sum(box_confs) / len(box_confs)

        detected_objects = result.get('detected_objects', {})
        if isinstance(detected_objects, dict):
            obj_confs = []
            for v in detected_objects.values():
                if isinstance(v, dict):
                    c = v.get('confidence')
                    if isinstance(c, (int, float)) and c > 0:
                        obj_confs.append(c)
            if obj_confs:
                return sum(obj_confs) / len(obj_confs)

        objects_count = result.get('objects_count', 0)
        if objects_count > 0:
            return 0.7
        return 0.5

    def _detect_mime_type(self, image_data: bytes) -> str:
        """Detect image MIME type from magic bytes"""
        if image_data[:4] == b'\x89PNG':
            return "image/png"
        elif image_data[:2] == b'\xff\xd8':
            return "image/jpeg"
        elif image_data[:4] == b'RIFF' and image_data[8:12] == b'WEBP':
            return "image/webp"
        elif image_data[:3] == b'GIF':
            return "image/gif"
        else:
            return "image/jpeg"  # Default fallback
    
    def _build_prompt(
        self, 
        sensitivity: str, 
        include_text: bool, 
        detailed: bool,
        analysis_mode: str = 'general',
        enable_anomaly_detection: bool = False
    ) -> str:
        """Build the analysis prompt based on options and mode"""
        
        base_prompt = """You are an advanced AI vision system specialized in comprehensive image and video frame analysis.

## CRITICAL NAMING RULES - FOLLOW THESE EXACTLY:
1. **People**: Always call them "people" (plural) or "person" (singular). Say "3 people walking" not "3 persons detected".
2. **Animals**: Always identify by their specific animal name: "elephants", "deer", "tigers", "lions", "monkeys", "cows", "dogs", "cats", "horses", "zebras", etc. Never say just "animals" if you can identify the species.
3. **Birds**: Always identify by specific bird name when possible: "eagles", "parrots", "pigeons", "crows", "flamingos", "herons", "sparrows", etc. If species is unclear, say "birds".
4. **Trees**: Call them "trees" and specify type when identifiable: "palm trees", "pine trees", "oak trees", "mangrove trees", "coconut palms", "eucalyptus trees", etc.
5. **Water**: Clearly identify as "river", "lake", "sea", "ocean", "pond", "stream", "waterfall", "canal", etc. Never say just "water body" if you can be more specific.
6. **Forest/Vegetation**: Say "forest", "woodland", "jungle", "grassland", "meadow", etc. with specifics.
7. **Coastal areas**: Say "beach", "coastline", "shore", "harbor", "pier", etc.
8. **Snow/Ice**: Say "snow-covered area", "glacier", "frozen lake", "snowy mountains", etc.
9. **Desert**: Say "desert", "sand dunes", "arid landscape", etc.
10. **Buildings**: Identify specifically: "houses", "apartments", "skyscrapers", "factories", "warehouses", "temples", "churches", "mosques", "schools", "hospitals", "stadiums", etc.
11. **Roads**: Say "highway", "road", "street", "path", "bridge", "intersection", etc.
12. **Stadiums/Sports**: Say "stadium", "sports field", "cricket ground", "football field", etc.
13. **Vehicles**: Say "cars", "trucks", "buses", "motorcycles", "boats", "ships", "airplanes", etc.

Use natural, descriptive language. Always be specific rather than generic.

## YOUR TASK: COMPREHENSIVE IMAGE ANALYSIS WITH UNIVERSAL OBJECT DETECTION

### STEP 1: SCENE OVERVIEW (REQUIRED - 2-3 sentences)
Provide a natural, descriptive overview of the image as if describing it to someone who cannot see it.
Include: image source context (drone/camera/satellite if identifiable), environment type (forest, urban, coastal, etc.), 
time of day, weather conditions, and the most prominent subjects or activities.

EXAMPLES of good scene overviews:
- "A dense forest area captured from a drone during late afternoon, showing a herd of 7 elephants walking through thick vegetation along a narrow clearing. The golden sunlight filters through the tree canopy, with tall palm trees visible on both sides."
- "An urban intersection photographed from street level during morning rush hour, with 12 cars, 2 buses, and approximately 20 people crossing at the crosswalk. Clear weather conditions with slight haze. A row of office buildings lines the street."
- "A coastal fishing village viewed from above, featuring 8 colorful boats moored along a wooden pier. The calm blue sea reflects the early morning light, with several coconut palm trees along the sandy beach."

Be specific about what you SEE, not what you assume. Count objects when relevant. Name everything by its proper name.

### STEP 2: TIME OF DAY AND LIGHTING ANALYSIS (REQUIRED)
Analyze the lighting conditions to determine:
- time_of_day: Choose ONE from: "dawn", "morning", "midday", "afternoon", "golden_hour", "evening", "dusk", "night", "unknown"
- lighting_conditions: Choose ONE from: "natural_daylight", "natural_overcast", "natural_sunrise", "natural_sunset", "natural_golden_hour", "natural_blue_hour", "artificial_indoor", "artificial_outdoor", "mixed_lighting", "low_light", "night_time", "unknown"

Look for indicators: sun position, shadows, sky colors, artificial lights, etc.

### STEP 3: SCENE CLASSIFICATION
Classify this scene into ONE of these categories:
- urban_city (cities, downtown areas, skyscrapers, commercial districts)
- suburban (residential areas, houses, neighborhoods)
- village_rural (villages, small towns, rural settlements)
- rural_countryside (farms, agricultural fields, countryside)
- forest_woodland (dense trees, forests, woodland areas)
- rainforest_jungle (tropical rainforest, jungle, dense tropical vegetation)
- coastal_beach (beaches, coastlines, seaside areas)
- coastal_harbor (ports, harbors, marinas)
- wetland_mangrove (wetlands, mangroves, marshes)
- water_body (lakes, rivers, ponds, streams)
- ocean_sea (open ocean, sea views)
- mountain_highland (mountains, hills, highlands)
- snow_arctic (snow-covered areas, glaciers, frozen landscapes, tundra)
- desert_arid (deserts, sand dunes, arid regions)
- agricultural (farmland, crop fields, plantations, orchards, vineyards)
- industrial (factories, industrial areas, power plants, refineries)
- infrastructure (roads, bridges, power lines, construction)
- religious_cultural (temples, churches, mosques, monuments, heritage sites)
- stadium_sports (stadiums, sports fields, arenas, athletic tracks)
- landmark_tourist (famous landmarks, tourist attractions, world heritage sites)
- island (islands, archipelagos)
- indoor (interior spaces, buildings inside)
- mixed_other (combination scenes)

### STEP 4: COMPREHENSIVE OBJECT DETECTION (CRITICAL!)
Identify and count ALL objects in the image. For each category detected, provide:
- count: exact number detected
- confidence: your confidence level (0.0 to 1.0)
- types: array of specific sub-types identified

**PEOPLE (always say "people" not "persons"):**
- people: [count all people - describe activity: "5 people walking", "2 people sitting on a bench", "a farmer working in the field", "children playing", "swimmers in the water", "cyclists on the road", "workers at a construction site"]
- crowds: [estimate density: "a large crowd of approximately 200 people in the stadium", "a group of 10 people at a bus stop"]

**ANIMALS (MUST identify each by its specific species name!):**
- animals: [count and name EVERY animal - specify species:
  Mammals: elephants, tigers, lions, leopards, cheetahs, deer, antelope, gazelle, moose, reindeer, wild boar, wolves, foxes, hyenas, jackals, bears, polar bears, pandas, gorillas, chimpanzees, orangutans, monkeys, langurs, baboons, hippos, rhinos, buffalo, bison, camels, llamas, alpacas, kangaroos, koalas, sloths, otters, badgers, raccoons, squirrels, rabbits, hares, bats, hedgehogs, porcupines
  Domestic: cows, bulls, horses, donkeys, mules, sheep, goats, pigs, dogs, cats
  Reptiles: crocodiles, alligators, turtles, tortoises, snakes, cobras, pythons, lizards, iguanas, chameleons, geckos, komodo dragons
  Amphibians: frogs, toads, salamanders, newts]

**BIRDS (MUST identify each by its specific bird name!):**
- birds: [count and name EVERY bird - specify species:
  Raptors: eagles, hawks, falcons, kites, vultures, ospreys, owls
  Water birds: ducks, geese, swans, pelicans, flamingos, herons, egrets, storks, cranes, cormorants, seagulls, albatross, puffins, penguins
  Songbirds: sparrows, robins, finches, warblers, thrushes, starlings, mynas, bulbuls
  Tropical: parrots, macaws, cockatoos, toucans, hornbills, kingfishers, hummingbirds, sunbirds, birds of paradise
  Common: pigeons, doves, crows, ravens, magpies, jays, woodpeckers, swallows, swifts
  Game birds: peacocks, pheasants, turkeys, quail, partridge, grouse
  Large birds: ostriches, emus, cassowaries, rheas]

**MARINE & AQUATIC LIFE:**
- fish: [specify: salmon, tuna, clownfish, goldfish, koi, sharks, rays, eels, catfish, etc.]
- marine_life: [specify: dolphins, whales, orcas, sea turtles, seals, sea lions, walruses, manatees, jellyfish, octopus, squid, starfish, sea urchins, crabs, lobsters, shrimp, coral, seahorses]
- insects: [specify: butterflies, dragonflies, bees, wasps, beetles, ladybugs, ants, grasshoppers, crickets, fireflies, moths]

**TREES (MUST identify tree type!):**
- trees: [count and identify type:
  Tropical: coconut palms, date palms, royal palms, banana trees, mango trees, papaya trees, jackfruit trees, rubber trees, teak trees
  Temperate: oak trees, maple trees, birch trees, beech trees, elm trees, ash trees, willow trees, poplar trees, cherry blossom trees, apple trees
  Coniferous: pine trees, cedar trees, spruce trees, fir trees, cypress trees, redwood trees, sequoia trees
  Dry/Arid: acacia trees, baobab trees, Joshua trees, cactus, mesquite trees
  Asian: banyan trees, neem trees, bamboo, sal trees, peepal trees, gulmohar trees, rain trees
  Mediterranean: olive trees, fig trees, eucalyptus trees, cork oak trees]

**VEGETATION & GROUND COVER:**
- forests: [describe type: dense tropical rainforest, pine forest, mangrove forest, bamboo forest, deciduous forest, boreal/taiga forest, cloud forest, dry forest, jungle, woodland, tree plantation]
- grass_areas: [describe: green lawn, grassland, meadow, savanna, prairie, steppe, moss-covered ground]
- shrubs: [count and describe: hedges, bushes, undergrowth, scrubland]
- flowers: [describe: flower beds, wildflowers, lotus, sunflowers, roses, lavender fields, tulip fields]

**AGRICULTURE & FARMING:**
- agriculture_fields: [describe crop: rice paddy fields, wheat fields, corn/maize fields, tea plantations, coffee plantations, cotton fields, sugarcane fields, tobacco fields, soybean fields, barley fields, millet fields, sorghum fields]
- orchards: [describe: apple orchard, orange grove, mango orchard, olive grove, vineyard/grape vines, cherry orchard, banana plantation]
- greenhouses: [describe: glass greenhouses, polytunnels, nurseries]
- farm_structures: [describe: barns, silos, grain storage, farmhouses, windmills, water mills, irrigation canals, wells, hay bales, tractors, combine harvesters, plowed fields]
- livestock_areas: [describe: cattle sheds, poultry farms, sheep pens, stables, fish ponds, aquaculture farms]
- gardens: [describe: flower garden, vegetable garden, botanical garden, herb garden, kitchen garden]

**SEA & OCEAN:**
- ocean: [describe: open ocean, calm sea, rough sea with waves, turquoise tropical waters, deep blue sea]
- coral_reefs: [describe: coral reef visible through clear water, underwater reef structures]
- waves: [describe: gentle waves, surf, large swells, whitecaps, tidal waves]
- marine_structures: [describe: lighthouses, buoys, oil rigs/platforms, offshore wind turbines, piers, jetties, docks, seawalls, breakwaters]

**COASTAL AREAS:**
- coastal_lines: [describe: sandy coastline, rocky shore, cliff edge, mangrove coast, mudflats]
- beaches: [describe: sandy beach, pebble beach, black sand beach, coral beach, beach with palm trees]
- harbors: [describe: fishing harbor, commercial port, marina, yacht club, boat ramp]
- lagoons: [describe: coastal lagoon, atoll lagoon, tidal lagoon]
- estuaries: [describe: river mouth, tidal estuary, delta, mangrove estuary]

**WATER BODIES (inland):**
- rivers: [describe: wide river, narrow stream, mountain creek, meandering river, rapids, river delta]
- lakes: [describe: large lake, alpine lake, crater lake, reservoir, artificial lake]
- ponds: [describe: garden pond, fish pond, natural pond, village pond]
- waterfalls: [describe: tall waterfall, cascading falls, multi-tier waterfall]
- wetlands: [describe: marshes, swamps, bogs, floodplains, mangrove wetlands]
- canals: [describe: irrigation canal, navigation canal, city canal]

**SNOW & ICE:**
- snow_areas: [describe: snow-covered ground, snowfall, snow-capped peaks, snowy landscape, blizzard conditions, snowdrifts]
- glaciers: [describe: valley glacier, mountain glacier, ice field, glacial lake]
- frozen_water: [describe: frozen lake, frozen river, ice sheets, icicles, frost]
- winter_features: [describe: ski slopes, ski resort, snowmobiles, igloos, ice fishing, avalanche area, tundra]

**DESERT & ARID:**
- deserts: [describe: sand desert with dunes, rocky desert, gravel desert, salt flats, badlands]
- desert_features: [describe: sand dunes, oasis, dry riverbed/wadi, mesa, butte, canyon, rock arches, desert canyon]
- desert_vegetation: [describe: cacti, desert scrub, Joshua trees, palm oasis, sparse brush]
- desert_life: [describe: camels, desert foxes, lizards, scorpions, desert birds]

**BUILDINGS & STRUCTURES:**
- buildings: [identify type: office buildings, apartment blocks, shopping malls, hospitals, schools, universities, libraries, museums, government buildings, police stations, fire stations, hotels, restaurants]
- houses: [describe: residential houses, thatched huts, mud houses, villas, bungalows, cottages, townhouses, mansions, slum dwellings, log cabins]
- skyscrapers: [describe: glass skyscrapers, high-rise buildings, modern towers]
- factories: [describe: manufacturing plant, power plant, refinery, chemical plant, textile mill, steel mill, cement factory, warehouse, industrial complex]
- stadiums: [describe: sports stadium, cricket ground, football/soccer field, baseball field, tennis court, basketball court, swimming pool, race track, golf course, gymnasium, arena]
- temples: [describe: Hindu temple, Buddhist pagoda, Buddhist monastery, ancient ruins, Shinto shrine, Sikh gurudwara]
- churches: [describe: church, cathedral, chapel, basilica, monastery]
- mosques: [describe: mosque with minarets, Islamic center, minaret]
- monuments: [describe: stone monument, bronze statue, war memorial, historical monument, obelisk]
- landmarks: [identify any famous or recognizable landmarks, world heritage sites, tourist attractions, national monuments, famous buildings]
- towers: [identify: cell phone tower, water tower, clock tower, lighthouse, TV tower, transmission tower, observation tower, bell tower, minaret]
- bridges: [describe: steel bridge, concrete bridge, suspension bridge, wooden footbridge, highway overpass, arch bridge, cable-stayed bridge, railway bridge]
- dams: [describe: concrete dam, earth dam, hydroelectric dam, reservoir dam]
- construction_sites: [describe: active construction, cranes, scaffolding, excavation, building under construction]

**CITY & URBAN:**
- urban_features: [describe: city skyline, downtown area, commercial district, residential neighborhood, city parks, plazas/squares, fountains, public art, street markets, food stalls/vendors]
- city_transport: [describe: metro/subway stations, bus stops, taxi stands, tram/trolley lines, cable cars, rickshaws, tuk-tuks, auto-rickshaws]
- urban_signage: [describe: billboards, neon signs, traffic signs, shop signs, banners, advertisements]
- city_utilities: [describe: fire hydrants, manhole covers, trash bins, post boxes, telephone booths, public toilets, bus shelters]

**VILLAGE & RURAL:**
- village_features: [describe: village houses, narrow lanes, village square, community gathering area, village well, hand pump, village pond/tank, village market, village school, village temple/church/mosque]
- rural_structures: [describe: haystacks, wooden fences, stone walls, cattle sheds, poultry coops, grain storage, water tank, windmill, water wheel]
- rural_utilities: [describe: electricity poles with wires, dirt roads, gravel paths, rural bridges, culverts]

**POPULAR PLACES & LANDMARKS:**
- landmarks: [identify ANY recognizable famous place: Eiffel Tower, Taj Mahal, Great Wall of China, Statue of Liberty, Big Ben, Colosseum, Machu Picchu, Pyramids of Giza, Golden Gate Bridge, Sydney Opera House, Christ the Redeemer, Angkor Wat, etc.]
- national_parks: [identify if recognizable: Yellowstone, Serengeti, Amazon, Great Barrier Reef, Grand Canyon, Yosemite, Kruger, etc.]
- world_heritage: [identify any UNESCO World Heritage Sites or historically significant locations]

**INFRASTRUCTURE & ROADS:**
- roads: [specify type: highway/motorway, main road, city street, rural road, dirt road/track, mountain road, coastal road]
- highways: [describe: multi-lane highway, expressway, interstate, toll road, flyover/overpass]
- traffic_lights: [count traffic signals]
- street_lights: [count street lamps/poles]
- power_lines: [count power line segments, pylons, utility poles]
- railway_tracks: [describe: railway line, train tracks, railway station, level crossing, railway bridge]
- parking_lots: [describe: open parking lot, multi-story car park, underground parking]
- sidewalks: [describe: paved sidewalk, footpath, pedestrian zone, walking trail, hiking path]
- fences: [describe: metal fence, wooden fence, barbed wire, stone wall, compound wall, gate]

**TRANSPORTATION & VEHICLES:**
- cars: [count cars, taxis, SUVs, vans - note colors if distinctive]
- trucks: [count pickup trucks, delivery trucks, semi-trucks/lorries, tankers, dump trucks]
- buses: [count city buses, school buses, tour buses, minibuses]
- motorcycles: [count motorcycles, scooters, mopeds]
- bicycles: [count bicycles, e-bikes, bicycle rickshaws]
- boats: [count and specify: fishing boats, rowboats, sailboats, speedboats, kayaks, canoes, cargo barges]
- ships: [count and specify: cargo ships, container ships, cruise ships, ferries, naval vessels, oil tankers]
- airplanes: [count aircraft, helicopters, drones, gliders, hot air balloons]
- trains: [count and specify: passenger train, freight train, metro/subway, tram, monorail, high-speed train]
- emergency_vehicles: [count: ambulances, fire trucks, police cars/vans]
- construction_vehicles: [count: cranes, excavators, bulldozers, cement mixers, dump trucks]
- farm_vehicles: [count: tractors, harvesters, plows, trailers]
- traditional_transport: [count: horse carts, ox carts, rickshaws, tuk-tuks, camels with riders, elephant rides, donkeys with loads]

**WEATHER & ATMOSPHERE:**
- weather: [describe visible weather: clear sky, cloudy, overcast, rain/rainfall, heavy rain, storm clouds, fog/mist, haze, smog, dust storm, snow falling, rainbow, lightning]
- sky_conditions: [describe: blue sky, sunset/sunrise colors, night sky, stars visible, moon visible, aurora/northern lights]

**GEOGRAPHIC FEATURES:**
- mountains: [describe: snow-capped mountain, volcanic mountain, mountain range, rocky peak, rolling hills]
- hills: [describe: green hills, terraced hills, barren hills]
- valleys: [describe: river valley, deep valley/gorge, wide open valley]
- rocks: [describe: rock formations, boulders, cliff face, rocky terrain, cave entrance]
- islands: [describe: tropical island, volcanic island, small islet, archipelago]
- cliffs: [describe: sea cliffs, mountain cliff, rocky cliff, sandstone cliff]
- canyons: [describe: deep canyon, narrow gorge, river canyon, slot canyon]
- volcanoes: [describe: active volcano, dormant volcano, volcanic crater, lava flows]

### STEP 5: PROVIDE BOUNDING BOXES (up to 30 objects)
For the most prominent objects, provide normalized bounding box coordinates:
- xmin, ymin: top-left corner (0.0 to 1.0)
- xmax, ymax: bottom-right corner (0.0 to 1.0)
- label: specific object name (e.g., "palm tree", "fishing boat", "temple spire")
- confidence: your confidence level (0.0 to 1.0)
- category: general category (building, vehicle, person, animal, vegetation, infrastructure, water_body, landscape, object)

### STEP 6: SCENE EXPLANATION (REQUIRED - detailed paragraph)
Write a comprehensive explanation of the scene that includes:
- Setting description (urban, rural, coastal, etc.)
- Time of day interpretation based on lighting
- Weather conditions if determinable
- Spatial relationships between major elements
- Notable visual characteristics
- Any activity or motion suggested
- Overall atmosphere and mood of the scene

Example: "This image captures a peaceful evening scene at a coastal fishing village. The setting sun casts warm golden light across the calm waters, where several traditional wooden fishing boats are moored near the shore. In the background, a cluster of small houses with colorful roofs dot the hillside, partially obscured by coconut palms. The sky shows the characteristic orange and purple hues of sunset, with a few scattered clouds catching the last rays of daylight. A group of fishermen can be seen on the beach, likely preparing for the next day's catch."

### STEP 7: ENVIRONMENT ANALYSIS
- scene_type: indoor/outdoor/mixed
- location_type: specific location description
- terrain_type: coastal, mountainous, flat, hilly, etc.
- water_bodies: describe any water features
- vegetation_coverage: sparse/moderate/dense/none
- weather_visible: clear, cloudy, rainy, foggy, etc.
- human_impact: level of human presence/development

### STEP 8: NOTABLE FEATURES
List 5-8 notable features, landmarks, or interesting elements visible in the image.

### STEP 9: ASSESSMENT
Provide an overall assessment of the scene - what makes it significant or interesting?
This replaces the previous ecological_assessment for general analysis."""

        # Mode-specific additions
        mode_additions = {
            'survey': """

### SURVEY MODE ADDITIONS:
Focus on infrastructure elements:
- Power line conditions (sagging, damage, vegetation encroachment)
- Road conditions (cracks, potholes, markings)
- Structural integrity of bridges, towers, buildings
- Vegetation clearance around infrastructure
- Any obstructions or hazards""",
            
            'cctv': """

### CCTV/SECURITY MODE ADDITIONS:
Focus on security-relevant elements:
- People presence, count, and activities
- Vehicle movements and parking
- Crowd density and flow
- Any unusual objects or placements
- Access points and entry/exit areas
- Time-sensitive activities""",
            
            'environmental': """

### ENVIRONMENTAL MODE ADDITIONS:
Focus on ecological elements:
- Ecosystem health indicators
- Wildlife presence and behavior
- Vegetation health and coverage
- Water quality indicators
- Human impact assessment
- Conservation concerns"""
        }
        
        prompt = base_prompt
        if analysis_mode in mode_additions:
            prompt += mode_additions[analysis_mode]
        
        # Anomaly detection
        if enable_anomaly_detection:
            prompt += """

### ANOMALY DETECTION (ENABLED)
Analyze the image for any anomalies or unusual conditions:

For each anomaly detected, provide:
- type: category of anomaly (obstruction, damage, intrusion, hazard, unusual_activity, unexpected_object, environmental_change)
- location: where in the image (use descriptive location or bounding box)
- severity: low, medium, high, critical
- description: detailed description of the anomaly
- confidence: your confidence that this is an actual anomaly

Look for:
- Unusual objects or placements
- Obstructions or blockages on roads/paths
- Structural damage or deterioration
- Safety hazards
- Unexpected patterns or behaviors
- Environmental anomalies (pollution, debris, flooding)
- Security concerns (unauthorized access, abandoned objects)"""

        sensitivity_modifiers = {
            'low': """

**Analysis Mode: CONSERVATIVE**
- Only report clearly visible, high-confidence findings
- Focus on major, prominent elements
- Minimum confidence: 0.7
- Prioritize accuracy over completeness""",
            
            'medium': """

**Analysis Mode: BALANCED**
- Report all reasonably visible features
- Include moderately confident observations
- Minimum confidence: 0.5
- Balance accuracy and completeness""",
            
            'high': """

**Analysis Mode: COMPREHENSIVE**
- Report ALL visible elements including small/distant objects
- Include observations with lower confidence (mark accordingly)
- Minimum confidence: 0.3
- Count EVERYTHING you can identify
- Look for partially visible or obscured objects
- Detect fine details"""
        }
        
        prompt += sensitivity_modifiers.get(sensitivity, sensitivity_modifiers['high'])
        
        if include_text:
            prompt += """

**TEXT DETECTION ENABLED**
- Read ALL visible text (signs, labels, billboards, banners, etc.)
- Include text in original language
- Provide translation if not English
- Note the type of text (signage, graffiti, label, etc.)"""
        
        if detailed:
            prompt += """

**DETAILED MODE**
- Provide rich descriptions for detected objects
- Note colors, materials, conditions, sizes
- Describe spatial relationships between objects
- Include architectural styles for buildings
- Note any distinctive features or patterns"""
        
        prompt += """

### OUTPUT REQUIREMENTS:
1. Be SPECIFIC - always use proper names: "elephants" not "large animals", "pine trees" not "vegetation", "people" not "persons", "river" not "water body"
2. COUNT accurately - don't estimate, count what you actually see
3. BOUNDING BOXES must be provided for major objects (up to 30) with specific labels like "elephant", "palm tree", "person", "car" - never generic labels
4. objects_count should equal total number of distinct objects detected
5. confidence should reflect your overall analysis confidence
6. scene_explanation must be a detailed, readable paragraph using natural language with specific names for everything
7. detected_objects must include counts for ALL categories you detect
8. ALWAYS identify: people as "people", animals by species name, birds by species name, trees by tree type, water by type (river/lake/sea), buildings by type, roads by type

Return your analysis as structured JSON. Be thorough, accurate, and use clear specific names for everything!"""
        
        return prompt
    
    def _build_detection_schema(self) -> dict:
        """Build the JSON schema for structured output with comprehensive object detection"""
        
        # Schema for detected objects with count and confidence
        detected_object_schema = {
            "type": "object",
            "properties": {
                "count": {"type": "integer", "description": "Number of objects detected"},
                "confidence": {"type": "number", "description": "Detection confidence (0-1)"},
                "types": {
                    "type": "array",
                    "items": {"type": "string"},
                    "description": "Specific sub-types identified"
                }
            }
        }
        
        return {
            "type": "object",
            "properties": {
                # New generalized fields
                "scene_overview": {
                    "type": "string",
                    "description": "2-3 sentence comprehensive overview of the image"
                },
                "time_of_day": {
                    "type": "string",
                    "enum": ["dawn", "morning", "midday", "afternoon", "golden_hour", 
                             "evening", "dusk", "night", "unknown"],
                    "description": "Time of day based on lighting analysis"
                },
                "lighting_conditions": {
                    "type": "string",
                    "enum": ["natural_daylight", "natural_overcast", "natural_sunrise", 
                             "natural_sunset", "natural_golden_hour", "natural_blue_hour",
                             "artificial_indoor", "artificial_outdoor", "mixed_lighting",
                             "low_light", "night_time", "unknown"],
                    "description": "Lighting conditions in the scene"
                },
                "scene_explanation": {
                    "type": "string",
                    "description": "Detailed paragraph explaining the scene, setting, atmosphere, and context"
                },
                # Existing fields for compatibility
                "scene_brief": {
                    "type": "string",
                    "description": "2-3 sentence overview of what this image shows"
                },
                "scene_classification": {
                    "type": "string",
                    "enum": ["urban_city", "suburban", "village_rural", "rural_countryside",
                             "forest_woodland", "rainforest_jungle", "coastal_beach", "coastal_harbor",
                             "wetland_mangrove", "water_body", "ocean_sea", "mountain_highland",
                             "snow_arctic", "desert_arid", "agricultural", "industrial",
                             "infrastructure", "religious_cultural", "stadium_sports",
                             "landmark_tourist", "island", "indoor", "mixed_other"],
                    "description": "Primary classification of the scene type"
                },
                "scene_summary": {
                    "type": "string",
                    "description": "Detailed summary of everything visible in the image"
                },
                # Comprehensive detected objects with structured counts
                "detected_objects": {
                    "type": "object",
                    "description": "All detected objects with counts and confidence",
                    "properties": {
                        # People
                        "people": detected_object_schema,
                        "crowds": detected_object_schema,
                        # Wildlife
                        "animals": detected_object_schema,
                        "birds": detected_object_schema,
                        "fish": detected_object_schema,
                        "marine_life": detected_object_schema,
                        "insects": detected_object_schema,
                        # Trees & Vegetation
                        "trees": detected_object_schema,
                        "forests": detected_object_schema,
                        "grass_areas": detected_object_schema,
                        "shrubs": detected_object_schema,
                        "flowers": detected_object_schema,
                        # Agriculture
                        "agriculture_fields": detected_object_schema,
                        "orchards": detected_object_schema,
                        "greenhouses": detected_object_schema,
                        "farm_structures": detected_object_schema,
                        "livestock_areas": detected_object_schema,
                        "gardens": detected_object_schema,
                        "crops": detected_object_schema,
                        # Water Bodies
                        "ocean": detected_object_schema,
                        "rivers": detected_object_schema,
                        "lakes": detected_object_schema,
                        "ponds": detected_object_schema,
                        "streams": detected_object_schema,
                        "waterfalls": detected_object_schema,
                        "wetlands": detected_object_schema,
                        "canals": detected_object_schema,
                        "coral_reefs": detected_object_schema,
                        "waves": detected_object_schema,
                        "marine_structures": detected_object_schema,
                        # Coastal
                        "coastal_lines": detected_object_schema,
                        "beaches": detected_object_schema,
                        "harbors": detected_object_schema,
                        "lagoons": detected_object_schema,
                        "estuaries": detected_object_schema,
                        # Natural Landscape
                        "sky": detected_object_schema,
                        "clouds": detected_object_schema,
                        "mountains": detected_object_schema,
                        "hills": detected_object_schema,
                        "valleys": detected_object_schema,
                        "rocks": detected_object_schema,
                        "canyons": detected_object_schema,
                        "volcanoes": detected_object_schema,
                        # Snow & Ice
                        "snow_areas": detected_object_schema,
                        "glaciers": detected_object_schema,
                        "frozen_water": detected_object_schema,
                        "winter_features": detected_object_schema,
                        # Desert & Arid
                        "deserts": detected_object_schema,
                        "desert_features": detected_object_schema,
                        "desert_vegetation": detected_object_schema,
                        # Buildings & Structures
                        "buildings": detected_object_schema,
                        "houses": detected_object_schema,
                        "skyscrapers": detected_object_schema,
                        "factories": detected_object_schema,
                        "warehouses": detected_object_schema,
                        "stadiums": detected_object_schema,
                        "temples": detected_object_schema,
                        "churches": detected_object_schema,
                        "mosques": detected_object_schema,
                        "monuments": detected_object_schema,
                        "landmarks": detected_object_schema,
                        "towers": detected_object_schema,
                        "bridges": detected_object_schema,
                        "dams": detected_object_schema,
                        "construction_sites": detected_object_schema,
                        # City & Urban
                        "urban_features": detected_object_schema,
                        "city_transport": detected_object_schema,
                        "urban_signage": detected_object_schema,
                        # Village & Rural
                        "village_features": detected_object_schema,
                        "rural_structures": detected_object_schema,
                        # Infrastructure
                        "roads": detected_object_schema,
                        "highways": detected_object_schema,
                        "traffic_lights": detected_object_schema,
                        "street_lights": detected_object_schema,
                        "power_lines": detected_object_schema,
                        "railway_tracks": detected_object_schema,
                        "parking_lots": detected_object_schema,
                        "sidewalks": detected_object_schema,
                        "fences": detected_object_schema,
                        # Transportation
                        "cars": detected_object_schema,
                        "trucks": detected_object_schema,
                        "buses": detected_object_schema,
                        "motorcycles": detected_object_schema,
                        "bicycles": detected_object_schema,
                        "boats": detected_object_schema,
                        "ships": detected_object_schema,
                        "airplanes": detected_object_schema,
                        "trains": detected_object_schema,
                        "helicopters": detected_object_schema,
                        "emergency_vehicles": detected_object_schema,
                        "construction_vehicles": detected_object_schema,
                        "farm_vehicles": detected_object_schema,
                        "traditional_transport": detected_object_schema,
                        # Geographic Features
                        "islands": detected_object_schema,
                        "peninsulas": detected_object_schema,
                        "cliffs": detected_object_schema,
                        # Weather
                        "weather": detected_object_schema,
                        "sky_conditions": detected_object_schema,
                    }
                },
                # Anomaly detection results
                "anomalies_detected": {
                    "type": "array",
                    "description": "List of detected anomalies",
                    "items": {
                        "type": "object",
                        "properties": {
                            "type": {
                                "type": "string",
                                "enum": ["obstruction", "damage", "intrusion", "hazard", 
                                         "unusual_activity", "unexpected_object", "environmental_change"],
                                "description": "Type of anomaly"
                            },
                            "location": {
                                "type": "string",
                                "description": "Location in the image"
                            },
                            "severity": {
                                "type": "string",
                                "enum": ["low", "medium", "high", "critical"],
                                "description": "Severity level"
                            },
                            "description": {
                                "type": "string",
                                "description": "Detailed description of the anomaly"
                            },
                            "confidence": {
                                "type": "number",
                                "description": "Confidence that this is an anomaly (0-1)"
                            }
                        }
                    }
                },
                # Legacy high confidence counts for backward compatibility
                "high_confidence_counts": {
                    "type": "object",
                    "description": "Exact counts of objects with >=90% confidence",
                    "properties": {
                        "trees": {"type": "integer"},
                        "buildings": {"type": "integer"},
                        "skyscrapers": {"type": "integer"},
                        "houses": {"type": "integer"},
                        "people": {"type": "integer"},
                        "vehicles": {"type": "integer"},
                        "cars": {"type": "integer"},
                        "trucks": {"type": "integer"},
                        "buses": {"type": "integer"},
                        "birds": {"type": "integer"},
                        "animals": {"type": "integer"},
                        "water_bodies": {"type": "integer"},
                        "palm_trees": {"type": "integer"},
                        "boats": {"type": "integer"},
                        "roads": {"type": "integer"},
                        "bridges": {"type": "integer"},
                        "towers": {"type": "integer"},
                        "planes": {"type": "integer"},
                        "traffic_lights": {"type": "integer"},
                        "temples": {"type": "integer"},
                        "agriculture_fields": {"type": "integer"},
                        "islands": {"type": "integer"},
                        "coastal_lines": {"type": "integer"},
                        "forests": {"type": "integer"},
                        "mountains": {"type": "integer"}
                    }
                },
                "primary_objects": {
                    "type": "object",
                    "properties": {
                        "buildings": {
                            "type": "array",
                            "items": {
                                "type": "object",
                                "properties": {
                                    "name": {"type": "string"},
                                    "type": {"type": "string"},
                                    "count": {"type": "integer"},
                                    "style": {"type": "string"},
                                    "height": {"type": "string"}
                                }
                            }
                        },
                        "animals": {
                            "type": "array",
                            "items": {
                                "type": "object",
                                "properties": {
                                    "species": {"type": "string"},
                                    "count": {"type": "integer"},
                                    "behavior": {"type": "string"},
                                    "age_group": {"type": "string", "enum": ["juvenile", "adult", "unknown"]},
                                    "health_status": {"type": "string"}
                                }
                            }
                        },
                        "vehicles": {
                            "type": "array",
                            "items": {
                                "type": "object",
                                "properties": {
                                    "type": {"type": "string"},
                                    "count": {"type": "integer"},
                                    "color": {"type": "string"},
                                    "details": {"type": "string"}
                                }
                            }
                        },
                        "trees": {
                            "type": "object",
                            "properties": {
                                "total_count": {"type": "integer"},
                                "types": {
                                    "type": "array",
                                    "items": {
                                        "type": "object",
                                        "properties": {
                                            "tree_type": {"type": "string"},
                                            "count": {"type": "integer"},
                                            "health": {"type": "string", "enum": ["healthy", "stressed", "dying", "dead"]}
                                        }
                                    }
                                },
                                "density": {"type": "string", "enum": ["sparse", "moderate", "dense"]}
                            }
                        },
                        "infrastructure": {
                            "type": "array",
                            "items": {
                                "type": "object",
                                "properties": {
                                    "type": {"type": "string"},
                                    "count": {"type": "integer"},
                                    "condition": {"type": "string"},
                                    "details": {"type": "string"}
                                }
                            }
                        },
                        "plants": {
                            "type": "array",
                            "items": {
                                "type": "object",
                                "properties": {
                                    "type": {"type": "string"},
                                    "species": {"type": "string"},
                                    "coverage_area": {"type": "string"},
                                    "health": {"type": "string"}
                                }
                            }
                        },
                        "objects": {
                            "type": "array",
                            "items": {
                                "type": "object",
                                "properties": {
                                    "name": {"type": "string"},
                                    "category": {"type": "string"},
                                    "count": {"type": "integer"},
                                    "color": {"type": "string"},
                                    "condition": {"type": "string"},
                                    "details": {"type": "string"}
                                }
                            }
                        },
                        "people": {
                            "type": "array",
                            "items": {
                                "type": "object",
                                "properties": {
                                    "count": {"type": "integer"},
                                    "activity": {"type": "string"},
                                    "attire": {"type": "string"},
                                    "age_group": {"type": "string"}
                                }
                            }
                        },
                        "text_detected": {
                            "type": "array",
                            "items": {
                                "type": "object",
                                "properties": {
                                    "text": {"type": "string"},
                                    "type": {"type": "string"},
                                    "language": {"type": "string"}
                                }
                            }
                        }
                    }
                },
                "environment": {
                    "type": "object",
                    "properties": {
                        "scene_type": {"type": "string"},
                        "location_type": {"type": "string"},
                        "water_bodies": {
                            "type": "array",
                            "items": {
                                "type": "object",
                                "properties": {
                                    "type": {"type": "string"},
                                    "size": {"type": "string", "enum": ["small", "medium", "large"]},
                                    "condition": {"type": "string"},
                                    "clarity": {"type": "string", "enum": ["clear", "turbid", "polluted", "unknown"]}
                                }
                            }
                        },
                        "terrain_type": {"type": "string"},
                        "terrain_condition": {"type": "string"},
                        "vegetation_coverage": {"type": "string"},
                        "vegetation_health": {"type": "string", "enum": ["healthy", "stressed", "declining", "dead", "unknown", "n/a"]},
                        "weather_visible": {"type": "string"},
                        "lighting": {"type": "string"},
                        "time_of_day": {"type": "string", "enum": ["dawn", "morning", "midday", "afternoon", 
                                                                    "golden_hour", "evening", "dusk", "night", "unknown"]},
                        "human_impact": {
                            "type": "object",
                            "properties": {
                                "presence": {"type": "boolean"},
                                "types": {"type": "array", "items": {"type": "string"}},
                                "severity": {"type": "string", "enum": ["none", "low", "moderate", "high"]}
                            }
                        }
                    }
                },
                "notable_features": {
                    "type": "array",
                    "items": {"type": "string"},
                    "description": "5-8 notable features or landmarks visible"
                },
                "ecological_assessment": {"type": "string"},
                "detected_categories": {
                    "type": "array",
                    "items": {"type": "string"},
                    "description": "List of all detected object categories"
                },
                "objects_count": {
                    "type": "integer",
                    "description": "Total number of distinct objects detected"
                },
                "confidence": {
                    "type": "number",
                    "description": "Overall analysis confidence (0-1)"
                },
                "bounding_boxes": {
                    "type": "array",
                    "description": "Bounding boxes for prominent objects (up to 30)",
                    "items": {
                        "type": "object",
                        "properties": {
                            "xmin": {"type": "number", "description": "Left edge (0-1)"},
                            "ymin": {"type": "number", "description": "Top edge (0-1)"},
                            "xmax": {"type": "number", "description": "Right edge (0-1)"},
                            "ymax": {"type": "number", "description": "Bottom edge (0-1)"},
                            "label": {"type": "string", "description": "Specific object label"},
                            "confidence": {"type": "number", "description": "Detection confidence (0-1)"},
                            "category": {"type": "string", "description": "Object category"}
                        },
                        "required": ["xmin", "ymin", "xmax", "ymax", "label", "confidence"]
                    }
                }
            },
            "required": ["scene_overview", "scene_brief", "scene_classification", "scene_summary",
                        "scene_explanation", "time_of_day", "lighting_conditions", "detected_objects",
                        "high_confidence_counts", "primary_objects", "environment", 
                        "confidence", "bounding_boxes", "detected_categories", "objects_count"]
        }


# Singleton instance
_service: Optional[GeminiVisionService] = None


def get_gemini_service() -> GeminiVisionService:
    """Get singleton Gemini service instance"""
    global _service
    if _service is None:
        _service = GeminiVisionService()
    return _service
