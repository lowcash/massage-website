import { ImageResponse } from 'next/og'

import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

import { OPEN_GRAPH_IMAGE } from '@/lib/config/site-config'

export const alt = OPEN_GRAPH_IMAGE.alt
export const size = OPEN_GRAPH_IMAGE.size

export const contentType = 'image/png'

// The renderer reads no webp, so src/assets/og holds png and jpg copies of the site's logo and hero photo.
async function asset(name: string, type: 'png' | 'jpeg') {
  const data = await readFile(join(process.cwd(), 'src/assets/og', name), 'base64')
  return `data:image/${type};base64,${data}`
}

export default async function OpenGraphImage() {
  const [photo, logo] = await Promise.all([asset('candle.jpg', 'jpeg'), asset('logo.png', 'png')])

  // The logo card sits in the middle: chat apps cut the preview to the centre square.
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', position: 'relative', overflow: 'hidden' }}>
        <img src={photo} alt='' width={1400} height={1171} style={{ position: 'absolute', top: -215, left: 0 }} />
        <div
          style={{
            position: 'absolute',
            left: 300,
            bottom: 36,
            width: 560,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            padding: '30px 0',
            background: '#ffffff',
            borderRadius: 4,
          }}
        >
          <img src={logo} alt='' width={480} height={106} />
          <div style={{ marginTop: 18, fontSize: 32, color: '#2c1622' }}>{OPEN_GRAPH_IMAGE.eyebrow}</div>
        </div>
      </div>
    ),
    { ...size },
  )
}
