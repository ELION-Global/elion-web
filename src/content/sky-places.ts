/**
 * Places for Live Sky. A visitor's place is guessed from their time zone (no
 * location permission, nothing leaves the browser) and can be changed. Each
 * place lists the IANA time zones that default to it.
 */

export interface SkyPlace {
  id: string
  name: string
  lat: number
  lon: number
  zones: string[]
}

export const SKY_PLACES: SkyPlace[] = [
  { id: 'kochi', name: 'Kochi', lat: 9.93, lon: 76.27, zones: [] },
  { id: 'chennai', name: 'Chennai', lat: 13.08, lon: 80.27, zones: [] },
  { id: 'bengaluru', name: 'Bengaluru', lat: 12.97, lon: 77.59, zones: [] },
  { id: 'mumbai', name: 'Mumbai', lat: 19.08, lon: 72.88, zones: [] },
  { id: 'delhi', name: 'New Delhi', lat: 28.61, lon: 77.21, zones: ['Asia/Kolkata', 'Asia/Calcutta'] },
  { id: 'kolkata', name: 'Kolkata', lat: 22.57, lon: 88.36, zones: [] },
  { id: 'dhaka', name: 'Dhaka', lat: 23.81, lon: 90.41, zones: ['Asia/Dhaka'] },
  { id: 'karachi', name: 'Karachi', lat: 24.86, lon: 67.01, zones: ['Asia/Karachi'] },
  { id: 'kathmandu', name: 'Kathmandu', lat: 27.72, lon: 85.32, zones: ['Asia/Kathmandu'] },
  { id: 'colombo', name: 'Colombo', lat: 6.93, lon: 79.86, zones: ['Asia/Colombo'] },
  { id: 'dubai', name: 'Dubai', lat: 25.2, lon: 55.27, zones: ['Asia/Dubai', 'Asia/Muscat'] },
  { id: 'riyadh', name: 'Riyadh', lat: 24.71, lon: 46.68, zones: ['Asia/Riyadh', 'Asia/Qatar', 'Asia/Kuwait', 'Asia/Bahrain'] },
  { id: 'tehran', name: 'Tehran', lat: 35.69, lon: 51.39, zones: ['Asia/Tehran'] },
  { id: 'istanbul', name: 'Istanbul', lat: 41.01, lon: 28.98, zones: ['Europe/Istanbul'] },
  { id: 'jerusalem', name: 'Jerusalem', lat: 31.77, lon: 35.21, zones: ['Asia/Jerusalem', 'Asia/Tel_Aviv', 'Asia/Gaza', 'Asia/Hebron', 'Asia/Amman', 'Asia/Beirut', 'Asia/Damascus'] },
  { id: 'cairo', name: 'Cairo', lat: 30.04, lon: 31.24, zones: ['Africa/Cairo'] },
  { id: 'lagos', name: 'Lagos', lat: 6.52, lon: 3.38, zones: ['Africa/Lagos', 'Africa/Accra', 'Africa/Abidjan', 'Africa/Dakar'] },
  { id: 'nairobi', name: 'Nairobi', lat: -1.29, lon: 36.82, zones: ['Africa/Nairobi', 'Africa/Addis_Ababa', 'Africa/Kampala', 'Africa/Dar_es_Salaam'] },
  { id: 'johannesburg', name: 'Johannesburg', lat: -26.2, lon: 28.05, zones: ['Africa/Johannesburg', 'Africa/Harare', 'Africa/Maputo', 'Africa/Lusaka'] },
  { id: 'kinshasa', name: 'Kinshasa', lat: -4.44, lon: 15.27, zones: ['Africa/Kinshasa', 'Africa/Luanda'] },
  { id: 'casablanca', name: 'Casablanca', lat: 33.57, lon: -7.59, zones: ['Africa/Casablanca', 'Africa/Algiers', 'Africa/Tunis'] },
  { id: 'london', name: 'London', lat: 51.51, lon: -0.13, zones: ['Europe/London', 'Europe/Dublin', 'Europe/Lisbon', 'Atlantic/Reykjavik', 'UTC', 'Etc/UTC', 'GMT'] },
  { id: 'paris', name: 'Paris', lat: 48.86, lon: 2.35, zones: ['Europe/Paris', 'Europe/Brussels', 'Europe/Amsterdam', 'Europe/Madrid', 'Europe/Rome', 'Europe/Zurich', 'Europe/Vienna', 'Europe/Berlin', 'Europe/Prague', 'Europe/Copenhagen', 'Europe/Oslo', 'Europe/Stockholm', 'Europe/Warsaw', 'Europe/Budapest', 'Europe/Belgrade'] },
  { id: 'athens', name: 'Athens', lat: 37.98, lon: 23.73, zones: ['Europe/Athens', 'Europe/Bucharest', 'Europe/Sofia', 'Europe/Helsinki', 'Europe/Kiev', 'Europe/Kyiv', 'Europe/Riga', 'Europe/Vilnius', 'Europe/Tallinn'] },
  { id: 'moscow', name: 'Moscow', lat: 55.76, lon: 37.62, zones: ['Europe/Moscow', 'Europe/Minsk'] },
  { id: 'tashkent', name: 'Tashkent', lat: 41.3, lon: 69.24, zones: ['Asia/Tashkent', 'Asia/Almaty', 'Asia/Bishkek'] },
  { id: 'bangkok', name: 'Bangkok', lat: 13.76, lon: 100.5, zones: ['Asia/Bangkok', 'Asia/Ho_Chi_Minh', 'Asia/Saigon', 'Asia/Phnom_Penh', 'Asia/Vientiane', 'Asia/Yangon'] },
  { id: 'jakarta', name: 'Jakarta', lat: -6.21, lon: 106.85, zones: ['Asia/Jakarta'] },
  { id: 'singapore', name: 'Singapore', lat: 1.35, lon: 103.82, zones: ['Asia/Singapore', 'Asia/Kuala_Lumpur'] },
  { id: 'manila', name: 'Manila', lat: 14.6, lon: 120.98, zones: ['Asia/Manila'] },
  { id: 'beijing', name: 'Beijing', lat: 39.9, lon: 116.4, zones: ['Asia/Shanghai', 'Asia/Chongqing', 'Asia/Harbin', 'Asia/Urumqi'] },
  { id: 'hongkong', name: 'Hong Kong', lat: 22.32, lon: 114.17, zones: ['Asia/Hong_Kong', 'Asia/Macau', 'Asia/Taipei'] },
  { id: 'seoul', name: 'Seoul', lat: 37.57, lon: 126.98, zones: ['Asia/Seoul', 'Asia/Pyongyang'] },
  { id: 'tokyo', name: 'Tokyo', lat: 35.68, lon: 139.69, zones: ['Asia/Tokyo'] },
  { id: 'sydney', name: 'Sydney', lat: -33.87, lon: 151.21, zones: ['Australia/Sydney', 'Australia/Melbourne', 'Australia/Brisbane', 'Australia/Hobart', 'Australia/Canberra'] },
  { id: 'perth', name: 'Perth', lat: -31.95, lon: 115.86, zones: ['Australia/Perth', 'Australia/Adelaide', 'Australia/Darwin'] },
  { id: 'auckland', name: 'Auckland', lat: -36.85, lon: 174.76, zones: ['Pacific/Auckland', 'Pacific/Fiji'] },
  { id: 'honolulu', name: 'Honolulu', lat: 21.31, lon: -157.86, zones: ['Pacific/Honolulu'] },
  { id: 'anchorage', name: 'Anchorage', lat: 61.22, lon: -149.9, zones: ['America/Anchorage'] },
  { id: 'losangeles', name: 'Los Angeles', lat: 34.05, lon: -118.24, zones: ['America/Los_Angeles', 'America/Vancouver', 'America/Tijuana'] },
  { id: 'denver', name: 'Denver', lat: 39.74, lon: -104.99, zones: ['America/Denver', 'America/Phoenix', 'America/Edmonton', 'America/Boise'] },
  { id: 'mexicocity', name: 'Mexico City', lat: 19.43, lon: -99.13, zones: ['America/Mexico_City', 'America/Monterrey', 'America/Guatemala', 'America/Costa_Rica', 'America/El_Salvador'] },
  { id: 'chicago', name: 'Chicago', lat: 41.88, lon: -87.63, zones: ['America/Chicago', 'America/Winnipeg'] },
  { id: 'newyork', name: 'New York', lat: 40.71, lon: -74.01, zones: ['America/New_York', 'America/Toronto', 'America/Detroit', 'America/Montreal', 'America/Havana', 'America/Nassau'] },
  { id: 'bogota', name: 'Bogotá', lat: 4.71, lon: -74.07, zones: ['America/Bogota', 'America/Lima', 'America/Guayaquil', 'America/Panama'] },
  { id: 'caracas', name: 'Caracas', lat: 10.48, lon: -66.9, zones: ['America/Caracas', 'America/La_Paz', 'America/Santo_Domingo', 'America/Puerto_Rico'] },
  { id: 'saopaulo', name: 'São Paulo', lat: -23.55, lon: -46.63, zones: ['America/Sao_Paulo', 'America/Recife', 'America/Bahia', 'America/Fortaleza', 'America/Belem'] },
  { id: 'buenosaires', name: 'Buenos Aires', lat: -34.6, lon: -58.38, zones: ['America/Argentina/Buenos_Aires', 'America/Buenos_Aires', 'America/Montevideo', 'America/Asuncion'] },
  { id: 'santiago', name: 'Santiago', lat: -33.45, lon: -70.67, zones: ['America/Santiago'] },
]

/** The place a time zone suggests, falling back to London. */
export function placeForZone(zone: string | undefined): SkyPlace {
  return SKY_PLACES.find((place) => zone && place.zones.includes(zone)) ?? SKY_PLACES.find((place) => place.id === 'london')!
}
