import Image from 'next/image'

import { siteContent, whatsappUrl } from '@/lib/content'
import { applyCzechNbsp, bindTail } from '@/lib/typography'

import doorImage from '@/src/assets/studio-door.webp'
import StudioMap from '@/src/components/features/StudioMap'
import { Print } from '@/src/components/shared/Print'

const { brand, contact } = siteContent
const EXTERNAL = { target: '_blank', rel: 'noopener noreferrer' }

export default function Contact() {
  return (
    <section id='contact' className='end' aria-labelledby='contact-heading'>
      <div className='in'>
        <div className='grid-12'>
          <h2 id='contact-heading'>{bindTail(applyCzechNbsp(contact.heading))}</h2>

          <div>
            <h3>{contact.contactHeading}</h3>
            <ul>
              <li>
                <a className='link' href={`tel:+${brand.phoneDigits}`}>
                  {applyCzechNbsp(brand.phone)}
                </a>
              </li>
              <li>
                <a className='link' href={whatsappUrl(contact.whatsappMessage)} {...EXTERNAL}>
                  {applyCzechNbsp(contact.whatsappCta)}
                </a>
              </li>
              <li>
                <a className='link' href={`mailto:${brand.email}`}>
                  {brand.email}
                </a>
              </li>
            </ul>
          </div>

          <div className='hours'>
            <h3>{contact.openingHoursHeading}</h3>
            <ul>
              {contact.openingHours.map((item) => (
                <li key={item.day}>
                  <span>{item.day}</span>
                  {applyCzechNbsp(item.hours)}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className='visit'>
          <StudioMap />
          <Print cut='door' mid className='door' data-reveal>
            <Image src={doorImage} alt={contact.doorAlt} sizes='(min-width: 761px) 34vw, 92vw' />
          </Print>
        </div>
      </div>
    </section>
  )
}
