import Image from 'next/image'

import { siteContent, whatsappUrl } from '@/lib/content'
import { applyCzechNbsp } from '@/lib/utils'

import voucherImage from '@/src/assets/voucher.webp'

const copy = siteContent.vouchers
const PHOTO_SIZES = '(min-width: 1440px) 460px, (min-width: 761px) 34vw, 66vw'

export default function GiftVouchers() {
  return (
    <section id='vouchers' className='gift' aria-labelledby='vouchers-heading'>
      <div className='in grid-12'>
        <div className='say'>
          <h2 id='vouchers-heading'>{applyCzechNbsp(copy.heading)}</h2>
          <p>{applyCzechNbsp(copy.description)}</p>
          <a className='btn' href={whatsappUrl(copy.whatsappMessage)} target='_blank' rel='noopener noreferrer'>
            {applyCzechNbsp(copy.cta)}
          </a>
        </div>

        {/* One card three times: only the top one is announced. */}
        <div className='fan' data-fan>
          <Image src={voucherImage} placeholder='blur' alt='' sizes={PHOTO_SIZES} />
          <Image src={voucherImage} placeholder='blur' alt='' sizes={PHOTO_SIZES} />
          <Image src={voucherImage} placeholder='blur' alt={copy.imageAlt} sizes={PHOTO_SIZES} />
        </div>
      </div>
    </section>
  )
}
