import { siteContent } from '@/lib/content'
import { applyCzechNbsp } from '@/lib/utils'

const { brand, footer } = siteContent
const EXTERNAL = { target: '_blank', rel: 'noopener noreferrer' }

export default function Footer() {
  return (
    <footer className='in'>
      <div className='bye'>
        <p>{applyCzechNbsp(`${brand.name}, ${footer.icoLabel}\u00a0${footer.ico}`)}</p>
        <p className='fine'>{applyCzechNbsp(footer.analyticsDisclosure)}</p>
        <div>
          <a className='link' href={brand.facebook} {...EXTERNAL}>
            {footer.facebook}
          </a>
          <a className='link' href={brand.instagram} {...EXTERNAL}>
            {footer.instagram}
          </a>
        </div>
      </div>
    </footer>
  )
}
