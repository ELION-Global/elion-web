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
}

/**
 * Facts about a product, stated as the product itself states them. No
 * projected numbers. Access to a product is decided by its operator, outside
 * ELION: nothing here (or anywhere in this repository) grants access.
 */
export interface ProductDetails {
  /** Legal operator of the service, exactly as the service itself states it. */
  operator: string
  /** The one public entry point, used under the service's normal public plans. */
  serviceUrl: string
  serviceLabel: string
  /** Commercial relationship. Shown in the first paragraph of the product page. */
  commercialTerms: string
  measures: string[]
  dataSources: string[]
  outputs: string[]
  /** Self-reported benchmark results, with where they come from. */
  measuredResults: MeasuredResult[]
  measuredResultsSource: string
  limitations: string[]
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

export interface Project {
  id: string
  name: string
  tagline: string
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
    description:
      'SCOPE finds and measures change on the ground (land clearing, construction, burn scars, flooding, water loss) by comparing Sentinel satellite imagery of a place against the same place in the same season a year earlier. It reports each changed area in hectares, with coordinates and a confidence score.',
    kind: 'product',
    status: 'operational',
    domain: 'Earth Observation',
    href: '/projects/scope',
    product: {
      operator: 'Jissal Gigi (sole proprietor), Kerala, India',
      serviceUrl: 'https://app.scopesatellite.com',
      serviceLabel: 'Open SCOPE (public plans and daily limits apply)',
      commercialTerms:
        'SCOPE is an ELION product, operated by Jissal Gigi as sole proprietor; ELION itself is not a registered entity. Hosted use is free up to a daily allowance and paid beyond it. Additional access is granted individually, per person, by Jissal Gigi.',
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
      outputs: [
        'Each changed area measured in hectares, with coordinates. Areas and confidence scores are computed from the imagery by SCOPE’s processing code, not written by a language model; SCOPE’s AI assistant only answers questions about the results.',
        'A confidence score and an alert status',
        'A time window between two clear satellite passes in which the change happened',
        'Likely or possible causes, offered with their evidence, never as fact',
        'Before and after imagery, a PDF report, and the areas as GeoJSON and CSV',
      ],
      measuredResults: [
        { value: '39 of 41', label: 'recorded disaster sites where SCOPE detected the change' },
        { value: '0 of 27', label: 'undisturbed control sites raised a false alarm' },
      ],
      measuredResultsSource:
        'SCOPE’s own benchmark against independently recorded events and control sites, as published by SCOPE; the method and the misses are described in its reports. These are self-reported results, not an independent audit.',
      limitations: [
        'Imagery resolves about 10–20 metres: single trees, small structures, vehicles and very small plots cannot be detected reliably.',
        'Cloud, haze, shadows, tides, flooding, seasonal vegetation and crop cycles can cause missed or false detections. Radar and seasonal history reduce this but cannot remove it.',
        'Confidence scores rank the strength of the combined evidence. They are not guaranteed probabilities.',
        'Change-type labels such as “construction” or “burn scar” are automated interpretations and may be wrong.',
        'It cannot say who caused a change or whether it was legal. It is a screening service, not a land survey, legal determination or site inspection.',
        'Place names are resolved automatically and can match the wrong location; the coordinates shown with every result should be checked.',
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
          'Additional access is decided personally by Jissal Gigi, for each person individually, with an amount set per person. It is never unlimited and never automatic. Contributing to ELION, a role, a label or any number of merged pull requests does not grant SCOPE access, and ELION has no means to grant it.',
        requestFormUrl:
          'https://github.com/ELION-Global/elion-web/issues/new?template=scope-access-request.yml',
      },
      privacy:
        'SCOPE states that it uses no advertising or tracking cookies, does not sell personal data, and runs its AI assistant on its own server. This page adds no analytics or trackers.',
      sourcesUrl: 'https://scopesatellite.com/terms.html',
    },
  },
]
