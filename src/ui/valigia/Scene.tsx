// Le scene del wizard della Valigia (doc/08-interfaccia.md, "Valigia"): un
// piccolo paesaggio SVG piatto e pastello per ogni domanda, che si muove piano
// (CSS in src/index.css, classi `v-…`). Alcune cambiano con la risposta: il
// panorama dei tipi, l'albero della stagione, i mezzi, la valigia del riepilogo.
//
// Regola: un elemento animato in CSS non ha l'attributo `transform` (il CSS lo
// sostituirebbe): si mette in posizione col <g> che lo contiene.

import type { CSSProperties, ReactNode } from 'react'
import type { Stagione } from '../../dominio/ambiente'
import { opzioniAttive, type Opzione, type Viaggio } from '../../dominio/valigia'
import { infoOpzioni, infoTipi } from '../infoValigia'
import type { IdDomanda } from './domande'

/** I colori delle scene: la palette dell'app più qualche tinta per acqua, sabbia e neve. */
const C = {
  salvia: '#587654',
  salviaScura: '#445d41',
  salviaChiara: '#7e9f7a',
  pastello: '#d6e8cf',
  prato: '#a9c89f',
  girasole: '#f0c869',
  girasoleScuro: '#d9a93b',
  panna: '#fffbf6',
  cielo: '#e3f1f8',
  mare: '#7fb8d8',
  mareScuro: '#5b9bc2',
  sabbia: '#f1e2c4',
  roccia: '#9aa59a',
  rocciaScura: '#7b877b',
  neve: '#ffffff',
  tronco: '#8a6a4b',
  rosso: '#d86b5a',
  rossoScuro: '#a8333a',
  blu: '#2f5a8a',
  arancio: '#e9893b',
  rosa: '#f3a9c0',
  grigio: '#c9cfc7',
  testo: '#2e3a2d',
  argento: '#c3c9cf',
  lavanda: '#cfc6f0',
}

/** Il fondo del riquadro di ogni domanda: sfuma passando da una all'altra. */
export const FONDI: Record<IdDomanda, string> = {
  giorni: '#fdf3d6',
  luogo: '#e9f3ec',
  stagione: '#eef6e8',
  tipi: '#e3f1f8',
  bagno: '#dff0f7',
  escursioni: '#e8f1e2',
  sci: '#e8eff6',
  estero: '#e6ecf8',
  mezzi: '#eef2ee',
  cucina: '#fbeee2',
  elegante: '#ece8fa',
  riepilogo: '#f3f8f0',
}

/** Il fondo della scena della stagione segue la stagione scelta. */
const FONDI_STAGIONE: Record<Stagione, string> = {
  primavera: '#eef6e8',
  estate: '#fdf3d6',
  autunno: '#f9eadb',
  inverno: '#e6eef5',
}

export function fondoScena(id: IdDomanda, viaggio: Viaggio): string {
  return id === 'stagione' ? FONDI_STAGIONE[viaggio.stagione] : FONDI[id]
}

interface ScenaProps {
  id: IdDomanda
  viaggio: Viaggio
  /** Solo nel riepilogo: la valigia si chiude. */
  chiusa?: boolean
}

/** La scena della domanda, larga quanto il riquadro. */
export function Scena({ id, viaggio, chiusa = false }: ScenaProps) {
  return (
    <svg
      viewBox="0 0 320 160"
      className="scena-valigia mx-auto aspect-[2/1] h-full max-w-full overflow-hidden"
      // Il disegno resta nelle sue proporzioni; sui riquadri larghi i bordi sfumano nel fondo.
      style={{
        maskImage: 'linear-gradient(to right, transparent, black 7%, black 93%, transparent)',
        WebkitMaskImage: 'linear-gradient(to right, transparent, black 7%, black 93%, transparent)',
      }}
      aria-hidden="true"
    >
      {disegno(id, viaggio, chiusa)}
    </svg>
  )
}

function disegno(id: IdDomanda, viaggio: Viaggio, chiusa: boolean): ReactNode {
  const si = (o: Opzione) => viaggio.opzioni.includes(o)
  switch (id) {
    case 'giorni':
      return <Giorni giorni={viaggio.giorni} />
    case 'luogo':
      return <Luogo scelto={viaggio.luogo !== undefined} />
    case 'stagione':
      return <StagioneScena stagione={viaggio.stagione} />
    case 'tipi':
      return <Panorama viaggio={viaggio} />
    case 'bagno':
      return <Bagno si={si('bagno')} />
    case 'escursioni':
      return <Escursioni />
    case 'sci':
      return <Neve />
    case 'estero':
      return <Estero />
    case 'mezzi':
      return <Mezzi auto={si('auto')} aereo={si('aereo')} treno={si('treno')} />
    case 'cucina':
      return <Cucina />
    case 'elegante':
      return <Elegante />
    case 'riepilogo':
      return <Valigia viaggio={viaggio} chiusa={chiusa} />
  }
}

const v = (variabili: Record<string, string | number>) => variabili as CSSProperties

// Pezzi comuni ----------------------------------------------------------------------

function Nuvola({ y, scala = 1, durata, ritardo }: { y: number; scala?: number; durata: number; ritardo: number }) {
  return (
    <g transform={`translate(0 ${y}) scale(${scala})`}>
      <g className="v-nuvola" style={v({ '--durata': `${durata}s`, '--ritardo': `-${ritardo}s` })}>
        <ellipse cx="30" cy="12" rx="22" ry="10" fill={C.neve} />
        <ellipse cx="18" cy="14" rx="14" ry="8" fill={C.neve} />
        <ellipse cx="44" cy="15" rx="13" ry="7" fill={C.neve} />
      </g>
    </g>
  )
}

function Sole({ x, y, r = 14 }: { x: number; y: number; r?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className="v-pulsa">
        <circle r={r + 7} fill={C.girasole} opacity="0.3" />
        <circle r={r} fill={C.girasole} />
      </g>
    </g>
  )
}

/** Cose che cadono dall'alto (petali, foglie, neve), sparse su tutta la larghezza. */
function Caduta({ colore, forma, quante = 9 }: { colore: string; forma: 'tondo' | 'foglia'; quante?: number }) {
  return Array.from({ length: quante }, (_, i) => {
    const x = 14 + ((i * 37) % 300)
    return (
      <g key={i} transform={`translate(${x} 0)`}>
        <g className="v-cade" style={v({ '--durata': `${4 + (i % 4)}s`, '--ritardo': `-${(i * 0.9) % 5}s` })}>
          {forma === 'tondo' ? (
            <circle r={2 + (i % 2)} fill={colore} />
          ) : (
            <ellipse rx="4" ry="2.2" fill={colore} />
          )}
        </g>
      </g>
    )
  })
}

// Le scene --------------------------------------------------------------------------

/** Un calendario che sfoglia al numero dei giorni, e un sole per giorno (oltre la settimana, la pila dei vestiti). */
function Giorni({ giorni }: { giorni: number }) {
  const soli = Math.min(giorni, 7)
  const pila = giorni > 7 ? Math.min(Math.ceil((giorni - 7) / 3), 6) : 0
  const vestiti = [C.blu, C.rosso, C.salviaChiara, C.girasoleScuro, C.lavanda, C.arancio]
  return (
    <>
      <Nuvola y={14} scala={0.8} durata={50} ritardo={10} />
      <rect x="0" y="146" width="320" height="14" fill={C.pastello} />
      {/* Il calendario */}
      <g transform="translate(46 26)">
        <rect x="4" y="6" width="96" height="106" rx="12" fill={C.testo} opacity="0.08" />
        <rect width="96" height="106" rx="12" fill={C.panna} />
        <path d="M0 12a12 12 0 0 1 12-12h72a12 12 0 0 1 12 12v18H0z" fill={C.rosso} />
        <rect x="22" y="-6" width="6" height="16" rx="3" fill={C.testo} />
        <rect x="68" y="-6" width="6" height="16" rx="3" fill={C.testo} />
        <g key={giorni} className="v-pagina">
          <text
            x="48"
            y="88"
            textAnchor="middle"
            fontSize="46"
            fontWeight="700"
            fill={C.testo}
            fontFamily="inherit"
          >
            {giorni}
          </text>
        </g>
      </g>
      {/* Un sole per giorno, fino a una settimana */}
      {Array.from({ length: soli }, (_, i) => (
        <g key={i} transform={`translate(${170 + (i % 4) * 30} ${40 + Math.floor(i / 4) * 30})`}>
          <g className="v-pop" style={v({ '--ritardo': `${i * 50}ms` })}>
            <circle r="11" fill={C.girasole} opacity="0.35" />
            <circle r="7.5" fill={C.girasole} />
          </g>
        </g>
      ))}
      {/* Oltre la settimana si lava: la pila dei vestiti cresce */}
      {Array.from({ length: pila }, (_, i) => (
        <g key={`v${i}`} transform={`translate(${232 + (i % 2) * 4} ${136 - i * 9})`}>
          <g className="v-pop" style={v({ '--ritardo': `${i * 60}ms` })}>
            <rect width="58" height="9" rx="3" fill={vestiti[i % vestiti.length]} />
          </g>
        </g>
      ))}
    </>
  )
}

/** Un albero che cambia con la stagione, con quello che cade. */
function StagioneScena({ stagione }: { stagione: Stagione }) {
  const chioma = { primavera: '#9cc98a', estate: C.salvia, autunno: C.arancio, inverno: 'none' }[stagione]
  return (
    <g key={stagione} className="animate-dissolvi">
      {stagione === 'estate' && <Sole x={262} y={36} r={16} />}
      {stagione !== 'estate' && <Nuvola y={16} durata={45} ritardo={20} />}
      <ellipse cx="160" cy="158" rx="190" ry="22" fill={stagione === 'inverno' ? C.neve : C.prato} />
      <g transform="translate(160 150)">
        <g className="v-dondola">
          <rect x="-6" y="-64" width="12" height="66" rx="4" fill={C.tronco} />
          {stagione === 'inverno' ? (
            <g stroke={C.tronco} strokeWidth="4" strokeLinecap="round" fill="none">
              <path d="M0 -50 L-26 -82 M-14 -66 L-30 -64 M0 -58 L22 -92 M12 -76 L32 -80 M0 -64 L2 -104" />
              <path d="M-26 -82 l-4 -3 M22 -92 l3 -4" stroke={C.neve} strokeWidth="5" />
            </g>
          ) : (
            <>
              <circle cx="0" cy="-82" r="36" fill={chioma} />
              <circle cx="-26" cy="-64" r="22" fill={chioma} />
              <circle cx="26" cy="-64" r="22" fill={chioma} />
              {stagione === 'primavera' &&
                [
                  [-18, -92],
                  [14, -100],
                  [24, -74],
                  [-30, -60],
                  [4, -70],
                  [-6, -108],
                ].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="4" fill={C.rosa} />)}
              {stagione === 'estate' &&
                [
                  [-16, -86],
                  [18, -94],
                  [22, -66],
                ].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="3.5" fill={C.rosso} />)}
            </>
          )}
        </g>
      </g>
      {stagione === 'primavera' && <Caduta colore={C.rosa} forma="foglia" quante={7} />}
      {stagione === 'autunno' && <Caduta colore={C.arancio} forma="foglia" />}
      {stagione === 'inverno' && <Caduta colore={C.neve} forma="tondo" quante={14} />}
    </g>
  )
}

/** Il panorama si compone: ogni tipo acceso fa salire il suo pezzo di paesaggio. */
function Panorama({ viaggio }: { viaggio: Viaggio }) {
  const ha = (t: (typeof viaggio.tipi)[number]) => viaggio.tipi.includes(t)
  const vuoto = viaggio.tipi.length === 0
  return (
    <>
      <Nuvola y={10} durata={42} ritardo={5} />
      <Nuvola y={34} scala={0.7} durata={60} ritardo={30} />
      {ha('montagna') && (
        <g className="v-sali">
          <path d="M-10 132 L60 40 L130 132Z" fill={C.roccia} />
          <path d="M60 40 L76 61 L66 58 L58 66 L50 58 L44 61Z" fill={C.neve} />
          <path d="M70 132 L130 62 L190 132Z" fill={C.rocciaScura} />
          <path d="M130 62 L143 77 L134 75 L128 81 L121 76Z" fill={C.neve} />
        </g>
      )}
      {ha('citta') && (
        <g className="v-sali" style={v({ animationDelay: '60ms' })}>
          {[
            [214, 70, 20],
            [236, 50, 22],
            [260, 80, 18],
            [280, 60, 24],
            [306, 86, 18],
          ].map(([x, y, w]) => (
            <g key={x}>
              <rect x={x} y={y} width={w} height={132 - y} fill={C.lavanda} />
              {Array.from({ length: Math.floor((132 - y) / 14) }, (_, i) => (
                <rect key={i} x={x + 5} y={y + 6 + i * 14} width={w - 10} height="4" rx="1" fill={C.panna} opacity="0.8" />
              ))}
            </g>
          ))}
        </g>
      )}
      <rect x="-10" y="128" width="340" height="40" fill={C.prato} />
      {ha('rifugio') && (
        <g className="v-sali" style={v({ animationDelay: '120ms' })}>
          <ellipse cx="196" cy="132" rx="46" ry="16" fill={C.salviaChiara} />
          <rect x="182" y="104" width="28" height="22" fill={C.panna} />
          <path d="M176 106 L196 88 L216 106Z" fill={C.rossoScuro} />
          <rect x="192" y="114" width="8" height="12" fill={C.tronco} />
        </g>
      )}
      {ha('mare') && (
        <g className="v-sali" style={v({ animationDelay: '40ms' })}>
          <rect x="150" y="126" width="180" height="40" fill={C.sabbia} />
          <rect x="190" y="132" width="140" height="30" fill={C.mare} />
          <g transform="translate(190 128)">
            <g className="v-onde">
              <path d={onda(180, 20, 6)} fill={C.mare} />
            </g>
          </g>
          <Sole x={290} y={26} r={11} />
        </g>
      )}
      {ha('campeggio') && (
        <g className="v-sali" style={v({ animationDelay: '160ms' })}>
          <path d="M84 144 L112 104 L140 144Z" fill={C.arancio} />
          <path d="M112 104 L104 144 L120 144Z" fill={C.panna} opacity="0.6" />
          <g transform="translate(152 146)">
            <rect x="-8" y="-2" width="16" height="4" rx="2" fill={C.tronco} />
            <g transform="translate(0 -2)">
              <path className="v-fiamma" d="M0 -14 C6 -8 6 -2 0 0 C-6 -2 -6 -8 0 -14Z" fill={C.girasole} />
            </g>
          </g>
        </g>
      )}
      {vuoto && (
        <g className="v-pop">
          <Valigetta x={136} y={78} />
          <g transform="translate(176 62)">
            <g className="v-pulsa">
              <circle r="13" fill={C.panna} />
              <text y="6" textAnchor="middle" fontSize="18" fontWeight="700" fill={C.salvia}>
                ?
              </text>
            </g>
          </g>
        </g>
      )}
    </>
  )
}

/** Una valigetta piccola, per il panorama vuoto. */
function Valigetta({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="14" y="-8" width="20" height="12" rx="4" fill="none" stroke={C.testo} strokeWidth="4" />
      <rect width="48" height="44" rx="8" fill={C.rosso} />
      <rect x="10" width="6" height="44" fill={C.rossoScuro} opacity="0.5" />
      <rect x="32" width="6" height="44" fill={C.rossoScuro} opacity="0.5" />
    </g>
  )
}

/** Un'onda ripetuta larga `largo` + 40, periodo 40: scorrendo di 40 torna uguale. */
function onda(largo: number, alto: number, ampiezza: number) {
  let d = `M0 ${ampiezza}`
  for (let x = 0; x < largo + 40; x += 40) d += ` q10 ${-ampiezza} 20 0 t20 0`
  return `${d} V${alto + ampiezza} H0Z`
}

/** Mare con le onde e il pallone; col sì gli schizzi e l'ombrellone aperto, col no chiuso. */
function Bagno({ si }: { si: boolean }) {
  return (
    <>
      <Sole x={56} y={34} r={15} />
      <Nuvola y={18} scala={0.8} durata={48} ritardo={14} />
      <rect x="0" y="108" width="320" height="60" fill={C.mare} />
      <g transform="translate(0 100)">
        <g className="v-onde" style={v({ '--durata': '5s' })}>
          <path d={onda(320, 14, 6)} fill={C.mare} />
        </g>
      </g>
      <g transform="translate(-20 122)">
        <g className="v-onde" style={v({ '--durata': '3s' })}>
          <path d={onda(340, 40, 5)} fill={C.mareScuro} opacity="0.55" />
        </g>
      </g>
      <path d="M-10 160 L-10 118 Q50 104 110 126 L130 160Z" fill={C.sabbia} />
      {/* L'ombrellone */}
      <g transform="translate(58 118)">
        <rect x="-1.5" y="-46" width="3" height="48" fill={C.tronco} />
        {si ? (
          <g key="aperto" className="v-pop">
            <path d="M-34 -42 Q0 -74 34 -42Z" fill={C.rosso} />
            <path d="M-12 -42 Q0 -74 12 -42Z" fill={C.panna} />
          </g>
        ) : (
          <path key="chiuso" className="v-pop" d="M0 -60 L6 -30 L-6 -30Z" fill={C.rosso} />
        )}
      </g>
      {/* Il pallone */}
      <g transform="translate(212 108)">
        <g className="v-galleggia">
          <circle r="16" fill={C.panna} />
          <path d="M-16 0 A16 16 0 0 1 0 -16 L0 0Z" fill={C.rosso} />
          <path d="M16 0 A16 16 0 0 1 0 16 L0 0Z" fill={C.blu} />
          <path d="M0 -16 A16 16 0 0 1 16 0 L0 0Z" fill={C.girasole} />
        </g>
        {si &&
          [
            [-22, -8, '-8px', 0],
            [22, -6, '8px', 0.4],
            [-12, -16, '-4px', 0.8],
            [14, -18, '5px', 1.2],
          ].map(([x, y, dx, r]) => (
            <g key={`${x}`} transform={`translate(${x} ${y})`}>
              <circle className="v-schizzo" r="3" fill={C.panna} style={v({ '--dx': dx, '--ritardo': `${r}s` })} />
            </g>
          ))}
      </g>
    </>
  )
}

/** Un sentiero a zig-zag sulla collina, impronte che compaiono e la bandierina in cima. */
function Escursioni() {
  const impronte: [number, number][] = [
    [70, 140],
    [104, 128],
    [138, 116],
    [116, 98],
    [150, 86],
    [186, 76],
    [206, 60],
  ]
  return (
    <>
      <Sole x={270} y={30} />
      <Nuvola y={22} scala={0.8} durata={52} ritardo={4} />
      <path d="M-10 160 L-10 140 Q120 120 160 80 Q200 40 230 44 Q290 60 330 120 L330 160Z" fill={C.prato} />
      <path d="M-10 160 Q120 150 200 112 Q260 92 330 120 V160Z" fill={C.salviaChiara} />
      <path
        d="M40 150 L104 128 L138 116 L112 98 L152 86 L186 74 L222 48"
        fill="none"
        stroke={C.sabbia}
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray="2 9"
      />
      {impronte.map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <g className="v-impronta" style={v({ '--ritardo': `${i * 0.45}s` })}>
            <ellipse cx="-3" cy="0" rx="2.4" ry="3.6" fill={C.tronco} />
            <ellipse cx="4" cy="-4" rx="2.4" ry="3.6" fill={C.tronco} />
          </g>
        </g>
      ))}
      <g transform="translate(226 18)">
        <rect x="-1.5" y="0" width="3" height="30" fill={C.testo} />
        <g transform="translate(1.5 2)">
          <path className="v-sventola" d="M0 0 L22 6 L0 12Z" fill={C.rosso} />
        </g>
      </g>
      {/* Uno scarpone */}
      <g transform="translate(40 108)">
        <path d="M0 0 h14 v12 q10 0 14 8 v6 H0Z" fill={C.tronco} />
        <rect y="22" width="28" height="4" rx="2" fill={C.testo} />
      </g>
    </>
  )
}

/** Il pendio innevato, gli abeti, gli sci piantati e la neve che cade. */
function Neve() {
  return (
    <>
      <path d="M-10 70 L60 20 L120 70Z" fill={C.roccia} opacity="0.6" />
      <path d="M60 20 L74 30 L60 34 L48 29Z" fill={C.neve} />
      <path d="M-10 160 L-10 100 Q140 60 330 110 V160Z" fill={C.neve} />
      {[
        [40, 104, 1],
        [72, 96, 0.8],
        [270, 104, 1.1],
      ].map(([x, y, s]) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
          <rect x="-3" y="0" width="6" height="10" fill={C.tronco} />
          <path d="M0 -40 L18 0 H-18Z" fill={C.salviaScura} />
          <path d="M0 -40 L9 -20 L0 -24 L-9 -20Z" fill={C.neve} />
        </g>
      ))}
      {/* Gli sci incrociati */}
      <g transform="translate(170 76)">
        <rect x="-4" y="-34" width="8" height="74" rx="4" fill={C.blu} transform="rotate(-14)" />
        <rect x="-4" y="-34" width="8" height="74" rx="4" fill={C.rossoScuro} transform="rotate(14)" />
      </g>
      <ellipse cx="170" cy="116" rx="26" ry="6" fill={C.cielo} />
      <Caduta colore={C.neve} forma="tondo" quante={16} />
    </>
  )
}

/** Il mappamondo che gira, con l'aereo in orbita. */
/** Una mappa piatta piegata in tre: la puntina cade sul posto e sopra passa la nuvoletta del meteo. */
function Luogo({ scelto }: { scelto: boolean }) {
  return (
    <>
      <g transform="translate(0 6)">
        <Nuvola y={4} scala={0.8} durata={46} ritardo={12} />
      </g>
      {/* La mappa: tre pannelli, quello di mezzo più scuro come una piega. */}
      <path d="M70 58 L130 46 L130 140 L70 152Z" fill={C.pastello} />
      <path d="M130 46 L190 58 L190 152 L130 140Z" fill={C.prato} />
      <path d="M190 58 L250 46 L250 140 L190 152Z" fill={C.pastello} />
      {/* Un fiume, una strada tratteggiata e un lago. */}
      <path d="M70 120 q30 -14 60 -4 q30 10 60 -6 q30 -14 60 -6" fill="none" stroke={C.mare} strokeWidth="5" strokeLinecap="round" />
      <path d="M84 70 q40 30 92 18 q40 -10 64 22" fill="none" stroke={C.panna} strokeWidth="2.5" strokeDasharray="5 5" strokeLinecap="round" />
      <ellipse cx="222" cy="78" rx="14" ry="7" fill={C.mare} />
      {[
        [96, 98],
        [108, 92],
        [208, 120],
      ].map(([x, y]) => (
        <path key={x} d={`M${x} ${y} l6 -12 l6 12Z`} fill={C.salviaChiara} />
      ))}
      {/* La puntina: cade quando c'è un posto, altrimenti un punto di domanda che galleggia. */}
      <g transform="translate(160 96)">
        <ellipse cy="2" rx="9" ry="3" fill={C.testo} opacity="0.15" />
        {scelto ? (
          <g className="v-scendi">
            <path d="M0 0 C-4 -10 -15 -18 -15 -30 A15 15 0 0 1 15 -30 C15 -18 4 -10 0 0Z" fill={C.rosso} />
            <circle cy="-30" r="6" fill={C.panna} />
          </g>
        ) : (
          <g className="v-galleggia">
            <circle cy="-30" r="15" fill={C.panna} stroke={C.salviaChiara} strokeWidth="2" strokeDasharray="4 4" />
            <text y="-24" textAnchor="middle" fontSize="18" fontWeight="700" fill={C.salvia}>
              ?
            </text>
          </g>
        )}
      </g>
      <Sole x={270} y={30} r={11} />
    </>
  )
}

function Estero() {
  return (
    <>
      {[
        [40, 30, 0],
        [280, 40, 0.6],
        [60, 120, 1.2],
        [262, 128, 1.8],
      ].map(([x, y, r]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <path className="v-brilla" d="M0 -6 L1.5 -1.5 L6 0 L1.5 1.5 L0 6 L-1.5 1.5 L-6 0 L-1.5 -1.5Z" fill={C.girasole} style={v({ '--ritardo': `${r}s` })} />
        </g>
      ))}
      <ellipse cx="160" cy="82" rx="96" ry="34" fill="none" stroke={C.salviaChiara} strokeWidth="2" strokeDasharray="4 6" />
      <defs>
        <clipPath id="v-globo">
          <circle cx="160" cy="82" r="50" />
        </clipPath>
      </defs>
      <circle cx="160" cy="82" r="50" fill={C.mare} />
      <g clipPath="url(#v-globo)">
        <g className="v-terra">
          {[0, 120].map((dx) => (
            <g key={dx} transform={`translate(${dx} 0)`}>
              <path d="M110 50 q14 -10 30 -2 q10 12 -4 22 q-16 4 -18 18 q-14 -6 -12 -20 q-6 -12 4 -18Z" fill={C.prato} />
              <path d="M158 92 q14 -6 24 4 q4 16 -10 24 q-10 -4 -14 -14 q-6 -6 0 -14Z" fill={C.prato} />
              <path d="M190 46 q18 -6 30 6 q-4 10 -16 10 q-12 2 -14 -16Z" fill={C.prato} />
            </g>
          ))}
        </g>
      </g>
      <circle cx="160" cy="82" r="50" fill="none" stroke={C.panna} strokeWidth="3" opacity="0.6" />
      {/* L'aereo gira attorno al globo */}
      <g className="v-orbita">
        <g transform="translate(160 18) rotate(90)">
          <path d="M0 -12 L3 -4 L14 2 L14 5 L3 2 L2 10 L6 13 L6 15 L0 13 L-6 15 L-6 13 L-2 10 L-3 2 L-14 5 L-14 2 L-3 -4Z" fill={C.rosso} />
        </g>
      </g>
    </>
  )
}

/** Cielo, binari e strada: i mezzi scelti si colorano e passano, gli altri restano fermi e grigi. */
function Mezzi({ auto, aereo, treno }: { auto: boolean; aereo: boolean; treno: boolean }) {
  return (
    <>
      <Nuvola y={8} scala={0.7} durata={50} ritardo={12} />
      {/* Cielo */}
      <g transform="translate(40 30)">
        <g className={aereo ? 'v-viaggia' : ''} style={v({ '--durata': '9s' })}>
          <g opacity={aereo ? 1 : 0.4}>
            <path
              d="M0 0 h46 q10 0 12 6 q-2 6 -12 6 h-46 l-6 -10Z M18 0 l12 -14 h6 l-6 14Z M18 12 l12 12 h6 l-6 -12Z M2 0 l-4 -10 h5 l7 10Z"
              fill={aereo ? C.panna : C.grigio}
              stroke={aereo ? C.blu : C.roccia}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
          </g>
        </g>
      </g>
      {/* Binari */}
      <rect x="0" y="96" width="320" height="3" fill={C.rocciaScura} />
      {Array.from({ length: 20 }, (_, i) => (
        <rect key={i} x={i * 17} y="94" width="4" height="7" fill={C.tronco} opacity="0.6" />
      ))}
      <g transform="translate(120 72)">
        <g className={treno ? 'v-viaggia' : ''} style={v({ '--durata': '6s' })}>
          <g opacity={treno ? 1 : 0.4}>
            {[0, 40, 80].map((x, i) => (
              <g key={x} transform={`translate(${-x} 0)`}>
                <rect width="36" height="20" rx={i === 0 ? 8 : 3} fill={treno ? C.rosso : C.grigio} />
                <rect x="6" y="4" width="10" height="7" rx="1.5" fill={C.panna} />
                <rect x="20" y="4" width="10" height="7" rx="1.5" fill={C.panna} />
                <circle cx="8" cy="21" r="3" fill={C.testo} />
                <circle cx="28" cy="21" r="3" fill={C.testo} />
              </g>
            ))}
          </g>
        </g>
      </g>
      {/* Strada */}
      <rect x="0" y="118" width="320" height="42" fill={C.rocciaScura} opacity="0.5" />
      <g transform="translate(0 138)">
        <g className={auto ? 'v-strada' : ''}>
          {Array.from({ length: 10 }, (_, i) => (
            <rect key={i} x={i * 40} y="0" width="20" height="3" fill={C.panna} />
          ))}
        </g>
      </g>
      <g transform="translate(150 120)">
        <g className={auto ? 'v-galleggia' : ''}>
          <g opacity={auto ? 1 : 0.45}>
            <path d="M0 14 q0 -6 6 -6 h8 l8 -10 h22 l10 10 h6 q6 0 6 6 v6 h-66Z" fill={auto ? C.blu : C.grigio} />
            <path d="M24 -0 h18 l7 7 h-30Z" fill={C.cielo} />
            <circle cx="14" cy="20" r="6" fill={C.testo} />
            <circle cx="52" cy="20" r="6" fill={C.testo} />
          </g>
        </g>
      </g>
    </>
  )
}

/** La moka sul fornello col vapore, e una padella con l'uovo. */
function Cucina() {
  return (
    <>
      <rect x="0" y="120" width="320" height="40" fill={C.sabbia} />
      <rect x="60" y="112" width="200" height="12" rx="4" fill={C.rocciaScura} />
      {/* Fiamma e moka */}
      <g transform="translate(110 112)">
        {[-8, 0, 8].map((x) => (
          <g key={x} transform={`translate(${x} 0)`}>
            <path className="v-fiamma" d="M0 -10 C4 -6 4 -1 0 0 C-4 -1 -4 -6 0 -10Z" fill={C.blu} opacity="0.7" />
          </g>
        ))}
        <path d="M-20 -8 L-16 -40 H16 L20 -8Z" fill={C.argento} />
        <rect x="-18" y="-44" width="36" height="6" rx="2" fill={C.rocciaScura} />
        <path d="M-14 -44 L-10 -70 H10 L14 -44Z" fill={C.argento} />
        <path d="M-10 -70 L0 -78 L10 -70Z" fill={C.rocciaScura} />
        <path d="M10 -64 q14 2 10 18" fill="none" stroke={C.testo} strokeWidth="4" strokeLinecap="round" />
        <path d="M-10 -66 l-8 -4" stroke={C.rocciaScura} strokeWidth="3" strokeLinecap="round" />
        {[0, 0.8, 1.6].map((r, i) => (
          <g key={r} transform={`translate(${-18 + i * 4} -78)`}>
            <path
              className="v-vapore"
              d="M0 0 q-6 -8 0 -16 q6 -8 0 -16"
              fill="none"
              stroke={C.panna}
              strokeWidth="4"
              strokeLinecap="round"
              style={v({ '--ritardo': `${r}s` })}
            />
          </g>
        ))}
      </g>
      {/* La padella con l'uovo */}
      <g transform="translate(200 104)">
        <ellipse cx="0" cy="0" rx="34" ry="10" fill={C.testo} />
        <ellipse cx="0" cy="-2" rx="28" ry="7" fill={C.rocciaScura} />
        <rect x="32" y="-4" width="34" height="6" rx="3" fill={C.tronco} />
        <g className="v-galleggia">
          <ellipse cx="-2" cy="-3" rx="14" ry="5" fill={C.panna} />
          <circle cx="-2" cy="-4" r="4" fill={C.girasole} />
        </g>
      </g>
    </>
  )
}

/** Il papillon e un calice con le bollicine, tra le scintille. */
function Elegante() {
  return (
    <>
      {[
        [50, 30, 0],
        [270, 26, 0.5],
        [96, 120, 1],
        [236, 112, 1.5],
        [160, 20, 0.8],
        [30, 96, 1.8],
      ].map(([x, y, r]) => (
        <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
          <path
            className="v-brilla"
            d="M0 -8 L2 -2 L8 0 L2 2 L0 8 L-2 2 L-8 0 L-2 -2Z"
            fill={C.girasole}
            style={v({ '--ritardo': `${r}s` })}
          />
        </g>
      ))}
      {/* Papillon */}
      <g transform="translate(120 80)">
        <g className="v-pulsa">
          <path d="M0 0 L-38 -22 Q-46 0 -38 22Z" fill={C.blu} />
          <path d="M0 0 L38 -22 Q46 0 38 22Z" fill={C.blu} />
          <rect x="-8" y="-10" width="16" height="20" rx="5" fill={C.testo} />
        </g>
      </g>
      {/* Calice */}
      <g transform="translate(214 46)">
        <path d="M-16 0 H16 Q16 30 0 34 Q-16 30 -16 0Z" fill={C.girasole} opacity="0.85" />
        <path d="M-16 0 H16 L15 6 H-15Z" fill={C.panna} />
        <rect x="-1.5" y="34" width="3" height="30" fill={C.argento} />
        <ellipse cx="0" cy="66" rx="14" ry="4" fill={C.argento} />
        {[-8, 0, 7].map((x, i) => (
          <g key={x} transform={`translate(${x} 26)`}>
            <circle className="v-bolla" r="1.8" fill={C.panna} style={v({ '--ritardo': `${i * 0.6}s` })} />
          </g>
        ))}
      </g>
    </>
  )
}

/** La valigia aperta: ci cadono dentro le risposte date; preparando la lista si chiude. */
function Valigia({ viaggio, chiusa }: { viaggio: Viaggio; chiusa: boolean }) {
  const cose = [...viaggio.tipi.map((t) => infoTipi[t]), ...opzioniAttive(viaggio).map((o) => infoOpzioni[o])].slice(0, 8)
  const colori = [C.blu, C.rosso, C.salvia, C.arancio, C.girasoleScuro, C.mareScuro, C.rossoScuro, C.salviaScura]
  return (
    <>
      <ellipse cx="160" cy="146" rx="96" ry="8" fill={C.testo} opacity="0.1" />
      <g transform="translate(0 0)">
        <g className={chiusa ? 'animate-rimbalza' : ''}>
          {/* Il fondo della valigia */}
          <rect x="82" y="84" width="156" height="60" rx="10" fill={C.rosso} />
          <rect x="88" y="84" width="144" height="12" fill={C.rossoScuro} opacity="0.4" />
          {/* Le risposte dentro */}
          <g style={{ opacity: chiusa ? 0 : 1, transition: 'opacity 200ms' }}>
            {cose.map(({ icona: Icona, etichetta }, i) => (
              <g key={etichetta} transform={`translate(${96 + (i % 4) * 34} ${i < 4 ? 88 : 114})`}>
                <g className="v-scendi" style={v({ '--ritardo': `${150 + i * 90}ms` })}>
                  <circle cx="13" cy="13" r="15" fill={C.panna} />
                  <Icona x={3} y={3} width={20} height={20} color={colori[i % colori.length]} strokeWidth={2.2} />
                </g>
              </g>
            ))}
          </g>
          {/* Il coperchio: aperto in piedi dietro, chiudendosi si ribalta sul fondo */}
          <g transform="translate(82 34)">
            <g className={`v-coperchio ${chiusa ? 'chiuso' : ''}`}>
              <rect width="156" height="50" rx="10" fill={chiusa ? C.rosso : C.rossoScuro} />
              <rect x="10" y="8" width="136" height="34" rx="6" fill={C.panna} opacity={chiusa ? 0 : 0.25} />
            </g>
          </g>
          <rect x="146" y="76" width="28" height="10" rx="3" fill="none" stroke={C.testo} strokeWidth="4" opacity={chiusa ? 1 : 0} />
          <rect x="112" y="84" width="6" height="60" fill={C.rossoScuro} opacity="0.35" />
          <rect x="202" y="84" width="6" height="60" fill={C.rossoScuro} opacity="0.35" />
        </g>
      </g>
      {chiusa &&
        [
          [70, 70],
          [250, 64],
          [160, 26],
        ].map(([x, y], i) => (
          <g key={x} transform={`translate(${x} ${y})`}>
            <path
              className="v-brilla"
              d="M0 -8 L2 -2 L8 0 L2 2 L0 8 L-2 2 L-8 0 L-2 -2Z"
              fill={C.girasole}
              style={v({ '--ritardo': `${i * 0.2}s` })}
            />
          </g>
        ))}
    </>
  )
}
