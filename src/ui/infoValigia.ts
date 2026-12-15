// Etichette e icone della Valigia (doc/08-interfaccia.md, "Valigia"), le
// stesse nel wizard e nei simbolini della lista.

import {
  Car,
  CookingPot,
  Flower2,
  Footprints,
  Globe,
  House,
  Landmark,
  Leaf,
  Mountain,
  MountainSnow,
  Plane,
  Snowflake,
  Sparkles,
  Sun,
  Tent,
  TrainFront,
  Waves,
  type LucideIcon,
} from 'lucide-react'
import type { Stagione } from '../dominio/ambiente'
import type { Opzione, TipoViaggio } from '../dominio/valigia'

export interface Info {
  etichetta: string
  icona: LucideIcon
}

export const infoTipi: Record<TipoViaggio, Info> = {
  mare: { etichetta: 'Mare', icona: Sun },
  montagna: { etichetta: 'Montagna', icona: Mountain },
  rifugio: { etichetta: 'Rifugio', icona: House },
  citta: { etichetta: 'Città', icona: Landmark },
  campeggio: { etichetta: 'Campeggio', icona: Tent },
}

export const infoStagioni: Record<Stagione, Info> = {
  primavera: { etichetta: 'Primavera', icona: Flower2 },
  estate: { etichetta: 'Estate', icona: Sun },
  autunno: { etichetta: 'Autunno', icona: Leaf },
  inverno: { etichetta: 'Inverno', icona: Snowflake },
}

export const infoOpzioni: Record<Opzione, Info> = {
  bagno: { etichetta: 'Bagno', icona: Waves },
  escursioni: { etichetta: 'Escursioni', icona: Footprints },
  estero: { etichetta: 'Estero', icona: Globe },
  auto: { etichetta: 'Auto', icona: Car },
  aereo: { etichetta: 'Aereo', icona: Plane },
  treno: { etichetta: 'Treno', icona: TrainFront },
  cucina: { etichetta: 'Si cucina', icona: CookingPot },
  elegante: { etichetta: 'Serate eleganti', icona: Sparkles },
  sci: { etichetta: 'Neve', icona: MountainSnow },
}
