import type { CSSProperties, HTMLAttributes, ReactNode } from 'react'

import { cn } from '@/lib/utils'

/** Hand-cut outline of a photograph: corner points in percent of its width and height, clockwise. */
type Cut = readonly (readonly [number, number])[]

const CUTS = {
  towel: [
    [0, 1.6],
    [19, 0.4],
    [43, 1.4],
    [72, 0],
    [99.4, 1],
    [99, 34],
    [100, 66],
    [99.2, 98.8],
    [71, 99.8],
    [46, 98.6],
    [18, 100],
    [0.6, 98.8],
    [1, 61],
    [0.2, 33],
  ],
  candle: [
    [0.6, 0.9],
    [33, 0.2],
    [68, 0.8],
    [99.4, 0.3],
    [99, 36],
    [99.7, 69],
    [99.2, 99.4],
    [66, 98.9],
    [31, 99.8],
    [0.5, 99.1],
    [1, 65],
    [0.2, 32],
  ],
  table: [
    [0, 1.4],
    [24, 0.2],
    [55, 1.2],
    [99.2, 0],
    [100, 36],
    [99.2, 70],
    [99.8, 98.8],
    [66, 100],
    [38, 98.8],
    [0.8, 99.8],
    [0.2, 58],
    [0.8, 27],
  ],
  chair: [
    [1.2, 0],
    [41, 1],
    [76, 0.2],
    [100, 1.2],
    [99, 33],
    [100, 68],
    [98.8, 99.4],
    [58, 98.8],
    [24, 100],
    [0.2, 99],
    [1, 62],
    [0, 21],
  ],
  oils: [
    [0, 0.5],
    [31, 1.3],
    [64, 0],
    [98.8, 0.9],
    [99.8, 41],
    [99, 73],
    [100, 100],
    [69, 98.9],
    [35, 99.6],
    [1.4, 98.6],
    [0.4, 55],
    [1, 31],
  ],
  door: [
    [0.8, 0],
    [37, 0.9],
    [70, 0.1],
    [100, 0.7],
    [99.1, 34],
    [99.9, 67],
    [99, 99.6],
    [62, 99],
    [28, 99.8],
    [0.1, 99.2],
    [1, 63],
    [0.1, 27],
  ],
} satisfies Record<string, Cut>

/** The same point on the mat, which is wider than the photo by --m on every side. */
function onMat(percent: number) {
  const shift = percent < 5 ? 0 : percent > 95 ? 2 : 1
  return `calc((100% - 2 * var(--m)) * ${percent / 100} + var(--m) * ${shift})`
}

function cutStyle(cut: Cut) {
  return {
    '--photo': `polygon(${cut.map(([x, y]) => `${x}% ${y}%`).join(', ')})`,
    '--mat': `polygon(${cut.map(([x, y]) => `${onMat(x)} ${onMat(y)}`).join(', ')})`,
  } as CSSProperties
}

interface PrintProps extends HTMLAttributes<HTMLSpanElement> {
  cut: keyof typeof CUTS
  /** Narrower mat for the smaller photographs. */
  mid?: boolean
  children: ReactNode
}

/** A photograph on a white mat whose edge follows the photo's own cut. A span, so it may sit inside a button. */
export function Print({ cut, mid = false, className, children, ...props }: PrintProps) {
  return (
    <span {...props} className={cn('print', mid && 'mid', className)} style={cutStyle(CUTS[cut])}>
      {children}
    </span>
  )
}
