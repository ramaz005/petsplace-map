import type { ReactNode, SVGProps } from 'react'

/**
 * Собственный набор иконок PetsPlace: сетка 24 px, линия 1.75, скруглённые концы.
 * Совпадает по толщине с lucide-react (strokeWidth 1.75), поэтому их можно ставить рядом.
 * duotone — заливка формы тем же цветом на 16 %: для плиток и чипсов, где иконка крупнее.
 */
export interface PPIconProps extends Omit<SVGProps<SVGSVGElement>, 'children'> {
  size?: number
  duotone?: boolean
  strokeWidth?: number
}

export type PPIcon = (props: PPIconProps) => ReactNode

/** Заливка формы: только fill и fillOpacity, подходит к любому SVG-элементу */
type ShapeFill = Pick<SVGProps<SVGElement>, 'fill' | 'fillOpacity'>

function createIcon(name: string, draw: (fill: ShapeFill) => ReactNode): PPIcon {
  function Icon({ size = 24, duotone = false, strokeWidth = 1.75, ...rest }: PPIconProps) {
    const fill: ShapeFill = duotone ? { fill: 'currentColor', fillOpacity: 0.16 } : { fill: 'none' }
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
        {...rest}
      >
        {draw(fill)}
      </svg>
    )
  }
  Icon.displayName = name
  return Icon
}

/** Ветклиника: скруглённый медицинский крест */
export const ClinicIcon = createIcon('ClinicIcon', (fill) => (
  <path
    {...fill}
    d="M9 5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V9h3.5a1.5 1.5 0 0 1 1.5 1.5v3a1.5 1.5 0 0 1-1.5 1.5H15v3.5a1.5 1.5 0 0 1-1.5 1.5h-3A1.5 1.5 0 0 1 9 18.5V15H5.5A1.5 1.5 0 0 1 4 13.5v-3A1.5 1.5 0 0 1 5.5 9H9z"
  />
))

/** Pet-friendly: чашка с паром */
export const CafeIcon = createIcon('CafeIcon', (fill) => (
  <>
    <path {...fill} d="M4.5 10h11.5v4.25A4.75 4.75 0 0 1 11.25 19h-2A4.75 4.75 0 0 1 4.5 14.25z" />
    <path d="M16 11.25h1.25a2.4 2.4 0 0 1 0 4.8H16" />
    <path d="M8.75 3.25c-.75.75-.75 1.5 0 2.25s.75 1.5 0 2.25M12.25 3.25c-.75.75-.75 1.5 0 2.25s.75 1.5 0 2.25" />
  </>
))

/** Площадка: дерево с веткой */
export const ParkIcon = createIcon('ParkIcon', (fill) => (
  <>
    <path
      {...fill}
      d="M12 3.5a5.5 5.5 0 0 1 5.35 6.8A3.75 3.75 0 0 1 15.5 17h-7a3.75 3.75 0 0 1-1.85-6.7A5.5 5.5 0 0 1 12 3.5z"
    />
    <path d="M12 20.5V11M12 13.5l2.25-2.25" />
  </>
))

/** Зоомагазин: пакет с косточкой */
export const ShopIcon = createIcon('ShopIcon', (fill) => (
  <>
    <path {...fill} d="M5.25 8.5h13.5l-.85 10.1a1.6 1.6 0 0 1-1.6 1.4H7.7a1.6 1.6 0 0 1-1.6-1.4z" />
    <path d="M9 8.5V7a3 3 0 0 1 6 0v1.5" />
    <path d="M10.25 14.25h3.5" />
    <path d="M10.25 14.25a1 1 0 1 1-.75-1.5M10.25 14.25a1 1 0 1 0-.75 1.5M13.75 14.25a1 1 0 1 0 .75-1.5M13.75 14.25a1 1 0 1 1 .75 1.5" />
  </>
))

/** Лапа: потерявшиеся питомцы и фирменные отметки */
export const PawIcon = createIcon('PawIcon', (fill) => (
  <>
    <path
      {...fill}
      d="M12 12.25c-2.75 0-4.75 2.5-4.75 4.6 0 1.55 1.15 2.45 2.55 2.2.8-.15 1.45-.45 2.2-.45s1.4.3 2.2.45c1.4.25 2.55-.65 2.55-2.2 0-2.1-2-4.6-4.75-4.6z"
    />
    <ellipse {...fill} cx="6.4" cy="10.4" rx="1.55" ry="2" transform="rotate(-18 6.4 10.4)" />
    <ellipse {...fill} cx="9.7" cy="6.6" rx="1.6" ry="2.15" />
    <ellipse {...fill} cx="14.3" cy="6.6" rx="1.6" ry="2.15" />
    <ellipse {...fill} cx="17.6" cy="10.4" rx="1.55" ry="2" transform="rotate(18 17.6 10.4)" />
  </>
))

/** Собака: аватар питомца */
export const DogIcon = createIcon('DogIcon', (fill) => (
  <>
    <path
      {...fill}
      d="M7.5 9.5C7.5 6.8 9.5 5 12 5s4.5 1.8 4.5 4.5V13c0 2.9-2 5-4.5 5s-4.5-2.1-4.5-5z"
    />
    <path d="M8.1 6.3C6.3 5.5 4.25 6.5 4.1 8.9c-.1 2 .6 3.9 2 4.9M15.9 6.3c1.8-.8 3.85.2 4 2.6.1 2-.6 3.9-2 4.9" />
    <path d="M10.25 10.5h.01M13.75 10.5h.01" strokeWidth={2.25} />
    <path d="M10.9 13.3h2.2L12 14.5z M12 14.5v1.25" />
  </>
))

/** Кошка: аватар питомца */
export const CatIcon = createIcon('CatIcon', (fill) => (
  <>
    <path
      {...fill}
      d="M5.5 5.25 9 8.1a10 10 0 0 1 6 0l3.5-2.85V13c0 3.6-2.9 6.25-6.5 6.25S5.5 16.6 5.5 13z"
    />
    <path d="M9.6 12.25h.01M14.4 12.25h.01" strokeWidth={2.25} />
    <path d="M11.2 14.75h1.6l-.8.9z" />
    <path d="M3.5 14.25l3 .25M3.75 16.75l2.85-.75M20.5 14.25l-3 .25M20.25 16.75l-2.85-.75" />
  </>
))

/** Событие: розетка выставки с лентами */
export const EventIcon = createIcon('EventIcon', (fill) => (
  <>
    <circle {...fill} cx="12" cy="9" r="5.5" />
    <path d="M9 13.8 7.5 20.5l3-1.5 1.5 2M15 13.8l1.5 6.7-3-1.5-1.5 2" />
    <path d="m12 6.6.75 1.5 1.65.25-1.2 1.15.3 1.65-1.5-.8-1.5.8.3-1.65-1.2-1.15 1.65-.25z" />
  </>
))

/** Груминг: ножницы */
export const GroomingIcon = createIcon('GroomingIcon', (fill) => (
  <>
    <circle {...fill} cx="6.5" cy="7" r="2.75" />
    <circle {...fill} cx="6.5" cy="17" r="2.75" />
    <path d="M8.9 8.5 20 17.5M8.9 15.5 20 6.5" />
  </>
))

/** Ветаптека: флакон с крестом */
export const PharmacyIcon = createIcon('PharmacyIcon', (fill) => (
  <>
    <path d="M8.5 3.5h7v3h-7z" />
    <path {...fill} d="M7 6.5h10v12.5a1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 7 19z" />
    <path d="M12 10.5v5M9.5 13h5" />
  </>
))

/** Передержка: дом с сердцем */
export const BoardingIcon = createIcon('BoardingIcon', (fill) => (
  <>
    <path {...fill} d="M4 10.5 12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19z" />
    <path d="M12 17.25s-3-1.75-3-3.6a1.55 1.55 0 0 1 3-.7 1.55 1.55 0 0 1 3 .7c0 1.85-3 3.6-3 3.6z" />
  </>
))

/** Дрессировка: свисток */
export const TrainingIcon = createIcon('TrainingIcon', (fill) => (
  <>
    <circle {...fill} cx="9" cy="14" r="5" />
    <path d="M12.5 10.4 20.5 9v4l-6.6.5" />
    <circle cx="9" cy="14" r="1.25" />
  </>
))
