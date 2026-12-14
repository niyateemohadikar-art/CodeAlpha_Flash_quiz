import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  BookOpen,
  BrainCircuit,
  LayoutDashboard,
  Layers,
  LogOut,
  Menu,
  UserCheck,
  X,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import BrandLogo from './BrandLogo'

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/flashcards', label: 'Flashcards', icon: Layers },
  { to: '/study', label: 'Study Mode', icon: BookOpen },
  { to: '/quiz', label: 'Quiz Mode', icon: BrainCircuit },
  { to: '/profile', label: 'Profile & Progress', icon: UserCheck },
]

export default function AppLayout() {
  const { user, profile, signOut } = useAuth()
  const navigate = useNavigate()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)

  const displayName =
    profile?.full_name ||
    user?.user_metadata?.full_name ||
    user?.email?.split('@')[0] ||
    'Student'

  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')

  const handleSignOut = async () => {
    try {
      setSigningOut(true)
      await signOut()
      navigate('/login', { replace: true })
    } catch (err) {
      console.error('Sign out error:', err)
    } finally {
      setSigningOut(false)
    }
  }

  const renderNavLinks = (onNavigate) => (
    <nav className="space-y-1.5">
      {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          onClick={onNavigate}
          className={({ isActive }) =>
            `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-150 ${
              isActive
                ? 'bg-violet-600 text-white shadow-sm shadow-violet-200'
                : 'text-slate-600 hover:bg-violet-50 hover:text-violet-700'
            }`
          }
        >
          {({ isActive }) => (
            <>
              <Icon
                className={`w-4.5 h-4.5 shrink-0 ${
                  isActive ? 'text-white' : 'text-violet-500'
                }`}
              />
              <span>{label}</span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  )

  return (
    <div className="min-h-screen bg-[#FAF8FF] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-68 lg:shrink-0 bg-white border-r border-violet-100/90 px-5 py-6 sticky top-0 h-screen">
        <div className="px-1 mb-8">
          <BrandLogo to="/dashboard" />
        </div>

        <div className="flex-1 overflow-y-auto">
          <p className="px-3.5 mb-2.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Learning Workspace
          </p>
          {renderNavLinks()}
        </div>

        <div className="pt-4 mt-4 border-t border-violet-100 space-y-3">
          <div className="flex items-center gap-3 px-2.5 py-2 rounded-2xl bg-[#FAF8FF] border border-violet-100">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center text-xs font-bold text-white shrink-0"
              style={{ backgroundColor: profile?.avatar_color || '#7C3AED' }}
            >
              {initials || 'ST'}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-900 truncate">
                {displayName}
              </p>
              <p className="text-xs text-slate-500 truncate">{user?.email}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl border border-violet-100 text-sm font-semibold text-slate-600 hover:text-rose-600 hover:bg-rose-50 hover:border-rose-200 transition cursor-pointer disabled:opacity-60"
          >
            <LogOut className="w-4 h-4" />
            {signingOut ? 'Signing out...' : 'Sign Out'}
          </button>
        </div>
      </aside>

      {/* Mobile / Tablet Header */}
      <header className="lg:hidden sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-violet-100 px-4 py-3 flex items-center justify-between">
        <BrandLogo to="/dashboard" size="sm" />
        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          className="p-2 rounded-xl bg-violet-50 text-violet-700 hover:bg-violet-100 transition cursor-pointer"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 z-40 bg-slate-900/35 backdrop-blur-xs"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="w-72 max-w-[85vw] h-full bg-white p-5 flex flex-col justify-between shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <div className="flex items-center justify-between mb-6">
                <BrandLogo to="/dashboard" size="sm" />
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="p-1.5 rounded-xl text-slate-500 hover:bg-violet-50 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              {renderNavLinks(() => setMobileMenuOpen(false))}
            </div>

            <div className="pt-4 border-t border-violet-100 space-y-3">
              <div className="px-2">
                <p className="text-sm font-semibold text-slate-900 truncate">
                  {displayName}
                </p>
                <p className="text-xs text-slate-500 truncate">{user?.email}</p>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                disabled={signingOut}
                className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl border border-violet-100 text-sm font-semibold text-slate-700 hover:bg-rose-50 hover:text-rose-600 transition cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                {signingOut ? 'Signing out...' : 'Sign Out'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 min-w-0">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
