import { Layers } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function BrandLogo({ to = '/', size = 'md' }) {
  const iconSize = size === 'sm' ? 'w-4 h-4' : 'w-5 h-5'
  const boxSize = size === 'sm' ? 'w-8 h-8 rounded-xl' : 'w-10 h-10 rounded-2xl'
  const textSize = size === 'sm' ? 'text-lg' : 'text-xl'

  return (
    <Link to={to} className="inline-flex items-center gap-2.5 group">
      <div
        className={`${boxSize} bg-gradient-to-br from-violet-600 to-purple-700 text-white flex items-center justify-center shadow-md shadow-violet-200 group-hover:scale-105 transition-transform`}
      >
        <Layers className={iconSize} />
      </div>
      <span
        className={`${textSize} font-extrabold tracking-tight text-slate-900 font-display`}
      >
        Lumina<span className="text-violet-600">Cards</span>
      </span>
    </Link>
  )
}
