/** Curated November guidance, checked November 2026; not live popularity data. */
export const seasonalGuide = {
  month: 'November',
  destinations: [
    {
      id: 'bali',
      name: 'Bali',
      country: 'Indonesia',
      region: 'Asia',
      season: 'Tropical escape',
      headline: 'Warm days, a slower island rhythm.',
      description:
        'Enjoy tropical warmth, temples, and time by the coast as Bali moves into its wet season.',
      note: 'November brings increasing rain and humidity. Keep outdoor plans flexible.',
      source:
        'https://www.indonesia.travel/nl/en/general-information/weather-climate-seasons/',
      sourceLabel: 'Indonesia Travel',
    },
    {
      id: 'tokyo',
      name: 'Tokyo',
      country: 'Japan',
      region: 'Asia',
      season: 'Late autumn',
      headline: 'Golden ginkgo and city gardens.',
      description:
        'Cooler days make November a lovely time for parks, neighbourhood walks, and autumn colour.',
      note: 'Foliage usually peaks from mid-November to early December; timing varies each year.',
      source: 'https://www.gotokyo.org/en/story/guide/autumn-leaves-forecast/',
      sourceLabel: 'GO TOKYO',
    },
    {
      id: 'tanzania',
      name: 'Tanzania',
      country: 'Tanzania',
      region: 'Africa',
      season: 'Short rains',
      headline: 'Safari landscapes in a different light.',
      description:
        'Explore Tanzania’s national parks during the November–December short-rains season.',
      note: 'Expect showers and changing road conditions. Wildlife sightings vary by park; this is not a promise of newborn animals.',
      source: 'https://www.tanzaniaparks.go.tz/plan-a-trip',
      sourceLabel: 'Tanzania National Parks',
    },
    {
      id: 'chiang-mai',
      name: 'Chiang Mai',
      country: 'Thailand',
      region: 'Asia',
      season: 'Cool season',
      headline: 'A cooler start to northern adventures.',
      description:
        'Northern Thailand enters its cool season in November, inviting temple visits and time outdoors.',
      note: 'Pack a layer for cooler evenings and higher elevations.',
      source: 'https://www.tourismthailand.org/Articles/thailand-november',
      sourceLabel: 'Tourism Authority of Thailand',
    },
    {
      id: 'dubai',
      name: 'Dubai',
      country: 'United Arab Emirates',
      region: 'Middle East',
      season: 'Outdoor season',
      headline: 'Step outside as the heat eases.',
      description:
        'November’s milder weather brings more comfortable days for waterfront walks and outdoor exploring.',
      note: 'Days can still feel warm; plan exposed activities for the cooler hours.',
      source:
        'https://www.visitdubai.com/en/articles/dubai-in-november-weather-guide',
      sourceLabel: 'Visit Dubai',
    },
    {
      id: 'new-zealand',
      name: 'New Zealand',
      country: 'New Zealand',
      region: 'Oceania',
      season: 'Late spring',
      headline: 'Longer days and landscapes in bloom.',
      description:
        'November rounds out spring with fresh greenery and more daylight for exploring.',
      note: 'Spring conditions change quickly. Bring layers and check local forecasts.',
      source:
        'https://traveltrade.newzealand.com/se/news/spring-events-new-zealand/',
      sourceLabel: 'Tourism New Zealand',
    },
    {
      id: 'madeira',
      name: 'Madeira',
      country: 'Portugal',
      region: 'Europe',
      season: 'Mild autumn',
      headline: 'Coastal calm and green mountain views.',
      description:
        'Mild coastal weather and a quieter autumn atmosphere suit relaxed island exploring.',
      note: 'Rain and mountain fog are possible. Check trail conditions before hiking.',
      source:
        'https://visitmadeira.com/en/blog/visit-madeira/when-is-the-best-time-to-visit-madeira/',
      sourceLabel: 'Visit Madeira',
    },
    {
      id: 'buenos-aires',
      name: 'Buenos Aires',
      country: 'Argentina',
      region: 'South America',
      season: 'Spring blossoms',
      headline: 'A city brushed with jacaranda purple.',
      description:
        'Spring brings flowering trees to the avenues and parks, with jacarandas typically blooming in November.',
      note: 'Bloom timing varies; make time for neighbourhood walks and leafy plazas.',
      source:
        'https://turismo.buenosaires.gob.ar/es/article/arboles-un-espectaculo-aparte',
      sourceLabel: 'Buenos Aires Tourism',
    },
  ],
} as const;

export type Destination =
  | (typeof seasonalGuide.destinations)[number]
  | {
      id: string;
      name: string;
      country: string;
      region: string;
      season: string;
      headline: string;
      description: string;
      note: string;
      source: string;
      sourceLabel: string;
    };

export const seasons = [
  {
    id: 'spring',
    name: 'Spring',
    months: 'Mar–May',
    icon: '✿',
    description:
      'Fresh starts, flowering streets, and days made for wandering.',
  },
  {
    id: 'summer',
    name: 'Summer',
    months: 'Jun–Aug',
    icon: '☀',
    description: 'Island days, open skies, and a little more time outdoors.',
  },
  {
    id: 'autumn',
    name: 'Autumn',
    months: 'Sep–Nov',
    icon: '❧',
    description:
      'Golden cities, tropical escapes, and spring on the other side of the world.',
  },
  {
    id: 'winter',
    name: 'Winter',
    months: 'Dec–Feb',
    icon: '❄',
    description: 'Find your snow-filled escape or follow the sunshine south.',
  },
] as const;
export type SeasonId = (typeof seasons)[number]['id'];

const japanSource = {
  source: 'https://www.japan.travel/en/ca/seasonal-information/',
  sourceLabel: 'Japan National Tourism Organization',
};
const australiaSource = {
  source:
    'https://www.australia.com/en-us/facts-and-planning/when-to-go/australias-seasons.html',
  sourceLabel: 'Tourism Australia',
};

/** Tabs describe travel months in the northern calendar; cards describe local conditions. */
export const destinationsBySeason: Record<SeasonId, readonly Destination[]> = {
  spring: [
    {
      id: 'kyoto-spring',
      name: 'Kyoto',
      country: 'Japan',
      region: 'Asia',
      season: 'Cherry blossom season',
      headline: 'Gardens waking up in pink.',
      description:
        'Discover spring blossoms and fresh greenery around temples and gardens.',
      note: 'Blossom timing varies each year. Popular locations can be busy.',
      ...japanSource,
    },
    {
      id: 'tokyo-spring',
      name: 'Tokyo',
      country: 'Japan',
      region: 'Asia',
      season: 'Spring walks',
      headline: 'A fresh perspective on the city.',
      description: 'Pair city neighbourhoods with parks and spring flowers.',
      note: 'Check local blossom forecasts when planning your dates.',
      ...japanSource,
    },
    {
      id: 'adelaide-spring',
      name: 'Adelaide',
      country: 'Australia',
      region: 'Oceania',
      season: 'Local autumn',
      headline: 'Autumn colours in the hills.',
      description:
        'March to May brings autumn to South Australia, with colour in the Adelaide Hills.',
      note: 'Autumn colours often peak around late April; timing varies.',
      source: 'https://southaustralia.com/plan-a-trip/weather-and-alerts',
      sourceLabel: 'South Australian Tourism Commission',
    },
  ],
  summer: [
    {
      ...seasonalGuide.destinations[0],
      id: 'bali-summer',
      season: 'Dry season',
      headline: 'Make room for island days.',
      description:
        'June to August falls within Bali’s generally drier season, suited to exploring the island outdoors.',
      note: 'Dry season does not guarantee rain-free days.',
    },
    {
      id: 'darwin-summer',
      name: 'Darwin',
      country: 'Australia',
      region: 'Oceania',
      season: 'Local dry season',
      headline: 'A different kind of winter escape.',
      description:
        'Northern Australia’s dry season makes June to August a good window to explore the Top End.',
      note: 'Check access and conditions before visiting remote parks.',
      ...australiaSource,
    },
    {
      id: 'hokkaido-summer',
      name: 'Hokkaido',
      country: 'Japan',
      region: 'Asia',
      season: 'Summer greenery',
      headline: 'Take the scenic route north.',
      description:
        'Explore Japan’s northern island as the landscape turns green for summer.',
      note: 'Weather varies by elevation; check conditions before outdoor trips.',
      source: 'https://www.japan.travel/en/plan/weather/',
      sourceLabel: 'Japan National Tourism Organization',
    },
  ],
  autumn: seasonalGuide.destinations,
  winter: [
    {
      id: 'hokkaido-winter',
      name: 'Hokkaido',
      country: 'Japan',
      region: 'Asia',
      season: 'Snow season',
      headline: 'Snow days and steaming onsen.',
      description:
        'Japan’s northern ski destinations offer winter snow and hot-spring escapes.',
      note: 'Snow conditions and resort opening dates vary.',
      ...japanSource,
    },
    {
      id: 'sydney-winter',
      name: 'Sydney',
      country: 'Australia',
      region: 'Oceania',
      season: 'Local summer',
      headline: 'Trade winter layers for coastal days.',
      description:
        'December to February is summer in southern Australia, with warm days for exploring the coast.',
      note: 'Plan for sun protection, summer crowds, and changing heat conditions.',
      ...australiaSource,
    },
    {
      ...seasonalGuide.destinations[3],
      id: 'chiang-mai-winter',
      headline: 'Cool mornings, unhurried exploring.',
      description:
        'Northern Thailand’s cool season continues into winter, a comfortable window for exploring temples and mountain scenery.',
      note: 'Higher elevations and evenings can feel chilly.',
      source: 'https://www.tourismthailand.my/weather_m.php',
    },
  ],
};

/** Decorative travel photographs; destination information is provided in text. */
export function destinationImage(id: string): string {
  const photos = id.startsWith('bali')
    ? 'photo-1537996194471-e657df975ab4'
    : id.startsWith('tokyo') || id.startsWith('kyoto')
      ? 'photo-1493976040374-85c8e12f0c0e'
      : id.startsWith('tanzania')
        ? 'photo-1516426122078-c23e76319801'
        : id.startsWith('dubai')
          ? 'photo-1512453979798-5ea266f8880c'
          : id.startsWith('sydney')
            ? 'photo-1506973035872-a4ec16b8e8d9'
            : id.startsWith('hokkaido-winter')
              ? 'photo-1418985991508-e47386d96a71'
              : id.startsWith('madeira') || id.startsWith('new-zealand')
                ? 'photo-1464822759023-fed622ff2c3b'
                : id.startsWith('buenos-aires')
                  ? 'photo-1517935706615-2717063c2225'
                  : 'photo-1476514525535-07fb3b4ae5f1';
  return `https://images.unsplash.com/${photos}?auto=format&fit=crop&w=720&q=80`;
}
