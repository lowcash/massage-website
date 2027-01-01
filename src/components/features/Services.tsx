import { siteContent } from '@/lib/content'
import { applyCzechNbsp, bindTail } from '@/lib/typography'

import SectionAnchor from '@/src/components/shared/SectionAnchor'

const { services, brand } = siteContent

export default function Services() {
  return (
    <section id='services' className='services' aria-labelledby='services-heading'>
      <div className='in'>
        <h2 id='services-heading'>{bindTail(applyCzechNbsp(services.heading))}</h2>

        {services.groups.map((group) => (
          <div key={group.id} className='group'>
            <h3 id={`services-group-${group.id}`}>{applyCzechNbsp(group.title)}</h3>
            <ul className='list' aria-labelledby={`services-group-${group.id}`}>
              {services.items
                .filter((item) => item.category === group.id)
                .map((service) => (
                  <li key={service.id} id={service.id} className='svc' data-reveal>
                    <h4>
                      {bindTail(applyCzechNbsp(service.name))}
                      {' '}
                      <span className='cost'>
                        <b>{applyCzechNbsp(service.price)}</b>
                        {service.duration ? <span>{applyCzechNbsp(service.duration)}</span> : null}
                      </span>
                    </h4>
                    <p className='desc'>{applyCzechNbsp(service.description)}</p>
                    <SectionAnchor
                      sectionId='booking'
                      service={service.name}
                      className='go'
                      aria-label={`${services.selectCta}: ${service.name}`}
                    >
                      <span>{services.selectCta}</span>
                    </SectionAnchor>
                  </li>
                ))}
            </ul>
          </div>
        ))}

        <div className='asklast'>
          <p>{applyCzechNbsp(services.question)}</p>
          <a className='link' href={`tel:+${brand.phoneDigits}`}>
            {applyCzechNbsp(brand.phone)}
          </a>
        </div>
      </div>
    </section>
  )
}
