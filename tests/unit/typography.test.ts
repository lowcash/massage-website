import { describe, expect, it } from 'vitest'

import { applyCzechNbsp, bindTail } from '@/lib/typography'

describe('applyCzechNbsp', () => {
  it('keeps the reflexive "se" with its verb, so the line breaks after it', () => {
    expect(bindTail(applyCzechNbsp('Těším se na Vaši návštěvu'))).toBe('Těším\u00A0se na\u00A0Vaši\u00A0návštěvu')
  })

  it('still binds the preposition "se" forward', () => {
    expect(applyCzechNbsp('Přijďte se mnou')).toBe('Přijďte se\u00A0mnou')
  })
})
