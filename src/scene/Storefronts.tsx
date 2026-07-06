import { LOCATIONS } from '../config/locations'
import { Storefront } from './Storefront'

export function Storefronts() {
  return (
    <>
      {LOCATIONS.map((loc) => (
        <Storefront key={loc.id} loc={loc} />
      ))}
    </>
  )
}
