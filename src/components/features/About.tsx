import Image from 'next/image'

import { siteContent } from '@/lib/content'
import { applyCzechNbsp, bindTail } from '@/lib/typography'

import portraitImage from '@/src/assets/portrait.webp'
import { Print } from '@/src/components/shared/Print'

const { about, brand } = siteContent

const CREDENTIALS = [
  { ...about.education, className: 'edu' },
  { ...about.practice, className: 'work' },
]

export default function About() {
  return (
    <section id='about' className='me' aria-labelledby='about-heading'>
      <div className='in grid-12'>
        <div className='say'>
          <h2 id='about-heading'>{applyCzechNbsp(about.heading)}</h2>
          <p className='who'>
            <b>{applyCzechNbsp(brand.therapistName)}</b>
            <span className='role'>{applyCzechNbsp(about.role)}</span>
            <span>{about.experience}</span>
          </p>
          <p className='aside'>{applyCzechNbsp(about.text)}</p>
        </div>

        {/* The candle cut suits this portrait as well; the two never meet on one screen. */}
        <Print cut='candle' className='portrait' data-reveal>
          <Image src={portraitImage} placeholder='blur' alt={about.portraitAlt} sizes='460px' />
        </Print>

        <div className='creds grid-12'>
          <h3>{applyCzechNbsp(about.credentialsHeading)}</h3>
          {CREDENTIALS.map((group) => (
            <div key={group.heading} className={`group-card ${group.className}`}>
              <h4>{group.heading}</h4>
              <ul>
                {group.items.map((item) => (
                  <li key={item}>{bindTail(applyCzechNbsp(item))}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
