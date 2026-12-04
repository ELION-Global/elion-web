import type { Status } from '@/lib/status'

/**
 * Two kinds of ELION work (docs/ELION_PLATFORM.md, "Research programs and products"):
 * - research: a program at concept or study stage. Describes intent and open
 *   questions; claims no built system or measured performance.
 * - product: a working, hosted service in the ELION portfolio that runs today
 *   and has measured results.
 */
export type ProjectKind = 'research' | 'product'

export const PROJECT_KIND_LABEL: Record<ProjectKind, string> = {
  research: 'Research program',
  product: 'Product',
}

export interface MeasuredResult {
  value: string
  label: string
  /** Optional count/total pair, drawn as a matrix with one dot per site. */
  count?: number
  total?: number
  /** 'hit' marks counted sites in the product's signal colour; 'clear' marks them as quiet. */
  tone?: 'hit' | 'clear'
}

/** A product's own brand, used only on its own page. Asset paths are under public/. */
export interface ProductBrand {
  mark: string
  markAlt: string
  /** Primary instrument colour (hex). */
  accent: string
  /** Highlight colour for detected change (hex). */
  signal: string
}

/** One real, published output of a product, with the product's own numbers. */
export interface ProductDetection {
  id: string
  /** Short label for the selector. */
  label: string
  where: string
  title: string
  summary: string
  sensor: string
  before: { period: string; image: string }
  after: { period: string; image: string }
  thumbnail: string
  changedAreas: number
  hectares: number
}

/**
 * Facts about a product, stated as the product itself states them. No
 * projected numbers. Access to a product is decided by its operator, outside
 * ELION: nothing here (or anywhere in this repository) grants access.
 */
export interface ProductDetails {
  /** Optional: operator, if the product page should name one. */
  operator?: string
  /** The one public entry point, used under the service's normal public plans. */
  serviceUrl: string
  serviceLabel: string
  brand: ProductBrand
  /** Commercial relationship. Shown in the first paragraph of the product page. */
  commercialTerms: string
  measures: string[]
  dataSources: string[]
  /** How a measurement is made, step by step, as the product describes it. */
  method: string[]
  outputs: string[]
  /** Real outputs published by the product, shown in the comparison viewer. */
  detections: ProductDetection[]
  detectionsSource: string
  imageryCredit: string
  /** Self-reported benchmark results, with where they come from. */
  measuredResults: MeasuredResult[]
  measuredResultsSource: string
  /** Each limit as a few plain words, with the product's full wording kept beside it. */
  limitations: { short: string; detail: string }[]
  /** How ELION missions would use the product as an instrument. */
  missionInstrument: {
    request: string[]
    returns: string[]
    /** Honest status of actual mission use. */
    status: string
  }
  access: {
    publicUse: string
    individualAccess: string
    requestFormUrl: string
  }
  privacy: string
  sourcesUrl: string
}

/**
 * The picture that explains a project at a glance. Research programs are drawn
 * as blueprint sketches (nothing claimed as built); products are drawn in full
 * colour from their own real output.
 */
export type ProjectPicture = 'orbit-network' | 'long-range' | 'ground-change'

export interface Project {
  id: string
  name: string
  tagline: string
  /** One plain sentence anyone can understand, from a school student to a professor. */
  plain: string
  picture: ProjectPicture
  description: string
  kind: ProjectKind
  /** Research programs: charter status. Products: 'operational'. */
  status: Status
  domain: string
  href: string
  /** GitHub repository in ELION-Global that backs a research program's work. */
  repo?: string
  product?: ProductDetails
}

export const projects: Project[] = [
  {
    id: 'skybridge',
    name: 'SKYBRIDGE',
    tagline: 'Future orbital transportation infrastructure.',
    plain: 'Roads between orbits, so people and cargo can move around space reliably.',
    picture: 'orbit-network',
    description:
      'A long-term engineering initiative to design and develop the infrastructure required for reliable, sustainable orbital transportation — connecting Earth to space for the benefit of humanity.',
    kind: 'research',
    status: 'concept',
    domain: 'Aerospace / Space Systems',
    href: '/projects/skybridge',
    repo: 'skybridge',
  },
  {
    id: 'love',
    name: 'LOVE',
    tagline: 'Long-range Orbital Vehicle for Everyone.',
    plain: 'A spacecraft for long journeys, designed from day one for people.',
    picture: 'long-range',
    description:
      'A spacecraft concept focused on accessibility, safety, and long-range orbital capability — designed from the beginning to serve people, not just payloads.',
    kind: 'research',
    status: 'concept',
    domain: 'Spacecraft / Aerospace',
    href: '/projects/love',
    repo: 'love',
  },
  {
    id: 'scope',
    name: 'SCOPE',
    tagline: 'Satellite change detection, running today.',
    plain: 'Finds and measures real changes on the ground, from space.',
    picture: 'ground-change',
    description:
      'SCOPE finds and measures change on the ground (land clearing, construction, burn scars, flooding, water loss) by comparing Sentinel satellite imagery of a place against the same place in the same season a year earlier. It reports each changed area in hectares, with coordinates and a confidence score.',
    kind: 'product',
    status: 'operational',
    domain: 'Earth Observation',
    href: '/projects/scope',
    product: {
      serviceUrl: 'https://app.scopesatellite.com',
      serviceLabel: 'Open SCOPE (public plans and daily limits apply)',
      brand: {
        mark: '/products/scope/mark.svg',
        markAlt: 'SCOPE mark',
        accent: '#38BDF8',
        signal: '#FB923C',
      },
      commercialTerms:
        'SCOPE is an ELION product. Hosted use is free up to a daily allowance and paid beyond it. Additional access is granted individually, per person, by a person who reviews each request.',
      measures: [
        'Land clearing and bare soil appearing',
        'New construction and earthworks',
        'Burn scars',
        'Flooding, and water appearing where there was none',
        'Drying and water loss',
      ],
      dataSources: [
        'Sentinel-2 optical imagery (European Space Agency, Copernicus), about 10 m per pixel',
        'Sentinel-1 radar (Copernicus), which sees through cloud and at night',
        'Sentinel-3 ocean colour, for water-quality anomalies (paid plans)',
        'The place’s own seasonal history, so ordinary seasonal change is not reported as an alert',
      ],
      method: [
        'Finds clear satellite passes over the place before and after the period being checked',
        'Compares the place against its own seasonal history, so ordinary seasonal change is not flagged',
        'Measures each changed area from the pixels and scores the strength of the combined evidence',
      ],
      outputs: [
        'Each changed area measured in hectares, with coordinates. Areas and confidence scores are computed from the imagery by SCOPE’s processing code, not written by a language model; SCOPE’s AI assistant only answers questions about the results.',
        'A confidence score and an alert status',
        'A time window between two clear satellite passes in which the change happened',
        'Likely or possible causes, offered with their evidence, never as fact',
        'Before and after imagery, a PDF report, and the areas as GeoJSON and CSV',
      ],
      detections: [
        {
          id: 'berlin',
          label: 'Grünheide, Germany',
          where: 'Grünheide, Brandenburg · Germany',
          title: 'Forest cleared for a factory',
          summary:
            'Pine forest replaced by cleared ground and the first completed hall of the Tesla Gigafactory. SCOPE measured the cleared area without being told a factory was coming.',
          sensor: 'Sentinel-2 optical',
          before: { period: 'Jun–Aug 2019', image: '/products/scope/berlin-before.jpg' },
          after: { period: 'Jun–Aug 2021', image: '/products/scope/berlin-after.jpg' },
          thumbnail: '/products/scope/berlin-thumb.jpg',
          changedAreas: 29,
          hectares: 283,
        },
        {
          id: 'gerd',
          label: 'Renaissance Dam, Ethiopia',
          where: 'Benishangul-Gumuz · Ethiopia',
          title: 'A reservoir filling behind a dam',
          summary:
            'Dry valley floor turning into open water as the Grand Ethiopian Renaissance Dam filled. The largest single change in these examples.',
          sensor: 'Sentinel-2 optical',
          before: { period: 'Nov 2019 – Feb 2020', image: '/products/scope/gerd-before.jpg' },
          after: { period: 'Nov 2023 – Feb 2024', image: '/products/scope/gerd-after.jpg' },
          thumbnail: '/products/scope/gerd-thumb.jpg',
          changedAreas: 84,
          hectares: 2975,
        },
        {
          id: 'mumbai',
          label: 'Navi Mumbai, India',
          where: 'Ulwe, Navi Mumbai · India',
          title: 'An airport built on flattened ground',
          summary:
            'Creek, mangrove and hillside replaced by levelled earth and runway works over six years of construction.',
          sensor: 'Sentinel-2 optical',
          before: { period: 'Jan–Mar 2018', image: '/products/scope/mumbai-before.jpg' },
          after: { period: 'Jan–Mar 2024', image: '/products/scope/mumbai-after.jpg' },
          thumbnail: '/products/scope/mumbai-thumb.jpg',
          changedAreas: 80,
          hectares: 840,
        },
        {
          id: 'lahaina',
          label: 'Lahaina, Hawaii',
          where: 'Lahaina, Maui · Hawaii',
          title: 'A town after the fire',
          summary:
            'The August 2023 wildfire, seen three days after it burned through. Grey ash and destroyed blocks where a dense town stood.',
          sensor: 'Sentinel-2 optical',
          before: { period: 'May – 7 Aug 2023', image: '/products/scope/lahaina-before.jpg' },
          after: { period: '10 Aug – 15 Oct 2023', image: '/products/scope/lahaina-after.jpg' },
          thumbnail: '/products/scope/lahaina-thumb.jpg',
          changedAreas: 16,
          hectares: 206,
        },
        {
          id: 'rome',
          label: 'Rome, Italy',
          where: 'Parco del Pineto, Rome · Italy',
          title: 'A wildfire found from imagery alone',
          summary:
            'Burn scar across an urban park from the fire of 4 July 2026, detected from imagery alone with no fire report given to the engine.',
          sensor: 'Optical imagery',
          before: { period: 'May – 3 Jul 2026', image: '/products/scope/rome-before.jpg' },
          after: { period: '10 Jul – 10 Sep 2026', image: '/products/scope/rome-after.jpg' },
          thumbnail: '/products/scope/rome-thumb.jpg',
          changedAreas: 29,
          hectares: 97,
        },
        {
          id: 'kerala',
          label: 'Aluva, India',
          where: 'Aluva, Kerala · India',
          title: 'A flood seen through monsoon cloud',
          summary:
            'The 2018 Kerala flood at its peak. Optical imagery was unusable for weeks under cloud; this result came from radar.',
          sensor: 'Sentinel-1 radar',
          before: { period: '25 Jun – 5 Aug 2018', image: '/products/scope/kerala-before.jpg' },
          after: { period: '14 – 24 Aug 2018', image: '/products/scope/kerala-after.jpg' },
          thumbnail: '/products/scope/kerala-thumb.jpg',
          changedAreas: 44,
          hectares: 316,
        },
      ],
      detectionsSource:
        'Real SCOPE output, with the areas and hectares SCOPE reported, as published on SCOPE’s own site. Imagery is shown as SCOPE produced it.',
      imageryCredit:
        'Contains modified Copernicus Sentinel data (European Space Agency), processed by SCOPE.',
      measuredResults: [
        {
          value: '39 of 41',
          label: 'recorded disaster sites where SCOPE detected the change',
          count: 39,
          total: 41,
          tone: 'hit',
        },
        {
          value: '0 of 27',
          label: 'undisturbed control sites raised a false alarm',
          count: 0,
          total: 27,
          tone: 'clear',
        },
      ],
      measuredResultsSource:
        'SCOPE’s own benchmark against independently recorded events and control sites, as published by SCOPE; the method and the misses are described in its reports. These are self-reported results, not an independent audit.',
      limitations: [
        {
          short: 'Too coarse for single trees or cars',
          detail:
            'Imagery resolves about 10–20 metres: single trees, small structures, vehicles and very small plots cannot be detected reliably.',
        },
        {
          short: 'Cloud, haze and seasons can fool it',
          detail:
            'Cloud, haze, shadows, tides, flooding, seasonal vegetation and crop cycles can cause missed or false detections. Radar and seasonal history reduce this but cannot remove it.',
        },
        {
          short: 'Confidence is a ranking, not a probability',
          detail:
            'Confidence scores rank the strength of the combined evidence. They are not guaranteed probabilities.',
        },
        {
          short: 'Change labels can be wrong',
          detail:
            'Change-type labels such as “construction” or “burn scar” are automated interpretations and may be wrong.',
        },
        {
          short: 'Cannot say who did it, or if it was legal',
          detail:
            'It cannot say who caused a change or whether it was legal. It is a screening service, not a land survey, legal determination or site inspection.',
        },
        {
          short: 'Place names can match the wrong spot',
          detail:
            'Place names are resolved automatically and can match the wrong location; the coordinates shown with every result should be checked.',
        },
      ],
      missionInstrument: {
        request: [
          'A contributor on an ELION mission names a place or draws the area on SCOPE’s map, using their own SCOPE account under SCOPE’s public plans or access granted to them individually.',
          'SCOPE compares the area against itself in the same season a year earlier, or against another chosen period.',
          'The mission attaches what SCOPE returns to its work unit, so reviewers can trace every number to the satellite scene it came from.',
        ],
        returns: [
          'The changed areas, each measured in hectares with coordinates, a confidence score and an alert status',
          'The time window in which the change happened',
          'Before and after imagery, a PDF report, and GeoJSON and CSV files of the areas',
        ],
        status:
          'No ELION mission has used SCOPE yet. When one does, that use will be recorded here as it happened; until then no example mission is described.',
      },
      access: {
        publicUse:
          'Anyone, including people arriving from ELION, uses SCOPE under its normal public plans and daily limits. There is no separate ELION entry path, quota or exception.',
        individualAccess:
          'Additional access is decided by a person, for each person individually, with an amount set per person. It is never unlimited and never automatic. Contributing to ELION, a role, a label or any number of merged pull requests does not grant SCOPE access, and ELION has no means to grant it.',
        requestFormUrl:
          'https://github.com/ELION-Global/elion-web/issues/new?template=scope-access-request.yml',
      },
      privacy:
        'SCOPE states that it uses no advertising or tracking cookies, does not sell personal data, and runs its AI assistant on its own server. This page adds no analytics or trackers.',
      sourcesUrl: 'https://scopesatellite.com/terms.html',
    },
  },
]
