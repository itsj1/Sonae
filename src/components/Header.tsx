import { ChevronLeft } from 'lucide-react'
import { useUI } from '../lib/ui'

export function Header({
  title,
  back,
  left,
  right,
}: {
  title: string
  back?: boolean
  left?: React.ReactNode
  right?: React.ReactNode
}) {
  const pop = useUI((s) => s.pop)
  return (
    <header className="header">
      <div className="header-side">
        {back ? (
          <button className="icon-btn accent" onClick={pop} aria-label="Retour">
            <ChevronLeft size={28} />
          </button>
        ) : (
          left
        )}
      </div>
      <h1 className="header-title">{title}</h1>
      <div className="header-side right">{right}</div>
    </header>
  )
}

export function Empty({ icon, title, text, children }: { icon: React.ReactNode; title: string; text: string; children?: React.ReactNode }) {
  return (
    <div className="empty">
      <div className="empty-icon">{icon}</div>
      <h2>{title}</h2>
      <p>{text}</p>
      {children}
    </div>
  )
}
