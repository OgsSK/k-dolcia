import { ImageResponse } from 'next/og'

export const alt = "K'Dolcia — La marketplace du sucré au Mali"
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export default function OGImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: 80,
          background: '#7C1D48',
          color: 'white',
          fontFamily: 'Georgia, serif',
        }}
      >
        <div
          style={{
            fontSize: 120,
            fontWeight: 700,
            letterSpacing: '-0.03em',
            display: 'flex',
          }}
        >
          K&apos;Dolcia
          <span style={{ color: '#D4A574' }}>.</span>
        </div>
        <div
          style={{
            fontSize: 40,
            marginTop: 24,
            color: 'rgba(255,255,255,0.8)',
            fontFamily: 'system-ui, sans-serif',
          }}
        >
          Le sucré, livré près de chez vous.
        </div>
        <div
          style={{
            fontSize: 24,
            marginTop: 48,
            color: 'rgba(255,255,255,0.6)',
            fontFamily: 'system-ui, sans-serif',
          }}
        >
          La marketplace du sucré au Mali · Bamako
        </div>
      </div>
    ),
    { ...size }
  )
}