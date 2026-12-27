'use client'

import { useState } from 'react'

import { siteContent } from '@/lib/content'
import { applyCzechNbsp } from '@/lib/utils'

const { brand, contact } = siteContent

/** Address panel. The Google map is loaded only after a click, so nothing is sent to Google before that. */
export default function StudioMap() {
  const [isMapShown, setIsMapShown] = useState(false)

  return (
    <div className='map' id='map'>
      {isMapShown ? (
        <iframe
          className='fresh'
          src={brand.mapsEmbed}
          title={contact.mapTitle}
          allowFullScreen
          referrerPolicy='no-referrer-when-downgrade'
        />
      ) : (
        <>
          <svg
            width='26'
            height='34'
            viewBox='0 0 26 34'
            fill='none'
            stroke='currentColor'
            strokeWidth='1.6'
            aria-hidden='true'
          >
            <path d='M13 32.5C6 24 1.5 18.3 1.5 12.8a11.5 11.5 0 0 1 23 0C24.5 18.3 20 24 13 32.5z' />
            <circle cx='13' cy='12.8' r='4' />
          </svg>
          <b>{applyCzechNbsp(`${brand.addressLine1}, ${brand.addressLine2}`)}</b>
          <a className='link' href={brand.mapsLink} target='_blank' rel='noopener noreferrer'>
            {applyCzechNbsp(contact.openInMaps)}
          </a>
          <button type='button' className='btn' onClick={() => setIsMapShown(true)}>
            {contact.showMap}
          </button>
          <small>{applyCzechNbsp(contact.mapNote)}</small>
        </>
      )}
    </div>
  )
}
