// Gaja - the site's coach mascot: a friendly elephant who pops up with hints, encouragement and
// congratulations in the opening trainer. (Original artwork, drawn in SVG.)
import { useEffect, useState } from 'react'

export function GajaFace({ size = 96, mood = 'happy' }) {
  const mouth = mood === 'oops' ? 'M44 66 Q50 62 56 66' : mood === 'wow' ? 'M46 64 Q50 70 54 64 Z' : 'M43 63 Q50 70 57 63'
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" className="gaja-face">
      {/* ears */}
      <ellipse cx="18" cy="48" rx="17" ry="24" fill="#8fa3c8" />
      <ellipse cx="82" cy="48" rx="17" ry="24" fill="#8fa3c8" />
      <ellipse cx="20" cy="49" rx="10" ry="16" fill="#f2b8c6" />
      <ellipse cx="80" cy="49" rx="10" ry="16" fill="#f2b8c6" />
      {/* head */}
      <ellipse cx="50" cy="48" rx="30" ry="29" fill="#a8b9da" />
      {/* headband with a gold jewel */}
      <path d="M22 32 Q50 18 78 32 L76 38 Q50 25 24 38 Z" fill="var(--accent, #c0392b)" />
      <circle cx="50" cy="26" r="5" fill="#e8b94f" stroke="#b8872a" strokeWidth="1.5" />
      {/* eyes */}
      <ellipse cx="39" cy="46" rx="5" ry={mood === 'wow' ? 6.5 : 5.5} fill="#1b2a4a" />
      <ellipse cx="61" cy="46" rx="5" ry={mood === 'wow' ? 6.5 : 5.5} fill="#1b2a4a" />
      <circle cx="40.5" cy="44" r="1.8" fill="#fff" />
      <circle cx="62.5" cy="44" r="1.8" fill="#fff" />
      {mood === 'oops' && <path d="M33 38 L44 41 M67 38 L56 41" stroke="#1b2a4a" strokeWidth="2" strokeLinecap="round" />}
      {/* cheeks */}
      <circle cx="31" cy="56" r="4" fill="#f2b8c6" opacity=".8" />
      <circle cx="69" cy="56" r="4" fill="#f2b8c6" opacity=".8" />
      {/* trunk */}
      <path d="M50 52 Q48 70 54 80 Q60 88 66 82" fill="none" stroke="#a8b9da" strokeWidth="11" strokeLinecap="round" />
      <path d={mouth} fill={mood === 'wow' ? '#1b2a4a' : 'none'} stroke="#1b2a4a" strokeWidth="2" strokeLinecap="round" />
      {/* tusks */}
      <path d="M40 66 Q37 74 42 77" fill="none" stroke="#fffaf1" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M60 66 Q63 74 58 77" fill="none" stroke="#fffaf1" strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  )
}

/** Pops up next to the board with a speech bubble; hides itself after a while. */
export default function Mascot({ say }) {
  const [shown, setShown] = useState(null)
  useEffect(() => {
    if (!say) return
    setShown(say)
    const t = setTimeout(() => setShown(null), say.ms || 5000)
    return () => clearTimeout(t)
  }, [say])
  if (!shown) return null
  return (
    <div className="gaja" role="status" key={shown.id}>
      <GajaFace size={72} mood={shown.mood} />
      <div className="gaja-bubble">{shown.text}</div>
    </div>
  )
}
