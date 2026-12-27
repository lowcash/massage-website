const PATHS = {
  up: { width: 14, height: 9, d: 'M1 8l6-6 6 6' },
  down: { width: 14, height: 9, d: 'M1 1l6 6 6-6' },
  left: { width: 9, height: 14, d: 'M8 1L2 7l6 6' },
  right: { width: 9, height: 14, d: 'M1 1l6 6-6 6' },
}

/** Thin arrow used by every control that moves something. */
export function Chevron({ direction }: { direction: keyof typeof PATHS }) {
  const { width, height, d } = PATHS[direction]

  return (
    <svg width={width} height={height} fill='none' stroke='currentColor' strokeWidth='1.5' aria-hidden='true'>
      <path d={d} />
    </svg>
  )
}
