import { DEMO_USER_LOCATION, PLACES } from '@/data/places'

type DistrictBounds = [west: number, south: number, east: number, north: number]

const boundsByDistrict = new Map<string, DistrictBounds>()
for (const { district, lat, lon, source } of PLACES) {
  if (!district || source === 'demo') continue
  const bounds = boundsByDistrict.get(district)
  if (!bounds) {
    boundsByDistrict.set(district, [lon, lat, lon, lat])
    continue
  }
  bounds[0] = Math.min(bounds[0], lon)
  bounds[1] = Math.min(bounds[1], lat)
  bounds[2] = Math.max(bounds[2], lon)
  bounds[3] = Math.max(bounds[3], lat)
}

export const DISTRICTS = [...boundsByDistrict.keys()].sort((a, b) =>
  a.replace(/^район /, '').localeCompare(b.replace(/^район /, ''), 'ru'),
)

export function districtBounds(district: string): DistrictBounds | undefined {
  return boundsByDistrict.get(district)
}

export function searchOrigin(district: string) {
  const bounds = districtBounds(district)
  if (!bounds) return DEMO_USER_LOCATION
  const [west, south, east, north] = bounds
  return { lat: (south + north) / 2, lon: (west + east) / 2 }
}
