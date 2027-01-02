import Image from 'next/image'

import { siteContent } from '@/lib/content'
import { applyCzechNbsp } from '@/lib/utils'

import candleImage from '@/src/assets/hero-candle.webp'
import towelImage from '@/src/assets/hero-towel.jpg'
import { Print } from '@/src/components/shared/Print'
import SectionAnchor from '@/src/components/shared/SectionAnchor'

const { hero, brand, contact, footer } = siteContent
const [weekdayHours] = contact.openingHours
const PHOTO_SIZES = '(min-width: 761px) 460px, 340px'

export default function Hero() {
  return (
    <section id='hero' className='stage' aria-labelledby='hero-heading'>
      <div className='hero in grid-12'>
        <div className='lead'>
          <h1 id='hero-heading'>{applyCzechNbsp(hero.title)}</h1>
          <p>{applyCzechNbsp(hero.lead)}</p>
          <div className='act'>
            <SectionAnchor sectionId='booking' className='btn'>
              {hero.cta}
            </SectionAnchor>
            <SectionAnchor sectionId='services' className='link'>
              {applyCzechNbsp(hero.secondaryCta)}
            </SectionAnchor>
          </div>
          <p className='where'>
            <SectionAnchor sectionId='map' className='link'>
              {applyCzechNbsp(`${brand.addressLine1}, ${footer.cityLabel}`)}
            </SectionAnchor>
            <span>{`${weekdayHours.day} ${weekdayHours.hours}`}</span>
          </p>
        </div>

        <div className='collage'>
          <Print cut='towel' className='towel' data-parallax='20' data-rate='-0.05'>
            <Image
              src={towelImage}
              placeholder='blur'
              alt={hero.towelAlt}
              sizes={PHOTO_SIZES}
              quality={80}
              priority
              fetchPriority='high'
            />
          </Print>
          <Print cut='candle' className='candle' data-parallax='17' data-rate='-0.043'>
            <Image
              src={candleImage}
              placeholder='blur'
              alt={hero.candleAlt}
              sizes={PHOTO_SIZES}
              quality={80}
              priority
            />
          </Print>
        </div>
      </div>
    </section>
  )
}
