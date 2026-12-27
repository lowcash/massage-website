import { siteContent } from '@/lib/content'
import { applyCzechNbsp } from '@/lib/utils'

import StudioGallery from '@/src/components/features/StudioGallery'

export default function Studio() {
  return (
    <section id='studio' className='studio' aria-labelledby='studio-heading'>
      <div className='in'>
        <h2 id='studio-heading'>{applyCzechNbsp(siteContent.studio.heading)}</h2>
        <StudioGallery />
      </div>
    </section>
  )
}
