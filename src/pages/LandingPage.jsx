import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  BrainCircuit,
  CheckCircle2,
  FolderKanban,
  Layers,
  RotateCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import BrandLogo from '../components/layout/BrandLogo'

const FEATURES = [
  {
    icon: Layers,
    title: 'Smart Flashcard Studio',
    description:
      'Create, edit, search, and organize Q&A flashcards by subject and difficulty with instant cloud persistence.',
  },
  {
    icon: BookOpen,
    title: 'Interactive 3D Study Mode',
    description:
      'Flip cards with smooth 3D animations, shuffle decks, and mark cards as Known or Need Practice.',
  },
  {
    icon: BrainCircuit,
    title: 'Auto-Generated Quizzes',
    description:
      'Turn any deck into a multiple-choice quiz with instant answer feedback, score calculation, and review.',
  },
  {
    icon: FolderKanban,
    title: 'Subject Organization',
    description:
      'Group flashcards into color-coded subjects so exam prep stays structured and distraction-free.',
  },
  {
    icon: BarChart3,
    title: 'Progress Analytics',
    description:
      'Track cards studied, mastery percentage, study history, and completed cards from your personal dashboard.',
  },
  {
    icon: ShieldCheck,
    title: 'Private & Secure Sync',
    description:
      'Protected by Supabase authentication and Row Level Security so only you can access your study library.',
  },
]

export default function LandingPage() {
  const { isAuthenticated } = useAuth()
  const [heroFlipped, setHeroFlipped] = useState(false)

  return (
    <div className="min-h-screen bg-[#FAF8FF] text-slate-900 flex flex-col">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-md border-b border-violet-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <BrandLogo to="/" />

          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-slate-600">
            <a href="#features" className="hover:text-violet-700 transition">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-violet-700 transition">
              How It Works
            </a>
          </nav>

          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-violet-600 text-white text-sm font-semibold hover:bg-violet-700 shadow-sm shadow-violet-200 transition"
              >
                Go to Dashboard
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:text-violet-700 hover:bg-violet-50 transition"
                >
                  Log In
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-violet-600 text-white text-sm font-semibold hover:bg-violet-700 shadow-sm shadow-violet-200 transition"
                >
                  Get Started
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-14 pb-20 sm:pt-20 sm:pb-28">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 -top-40 -z-10 flex justify-center blur-3xl opacity-45 pointer-events-none"
        >
          <div className="w-[46rem] h-[22rem] rounded-full bg-gradient-to-tr from-violet-300 via-purple-200 to-indigo-200" />
        </div>

        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-violet-100/90 border border-violet-200 text-violet-700 text-xs font-bold tracking-wide uppercase">
              <Sparkles className="w-3.5 h-3.5" />
              Active Recall Study Platform
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 leading-[1.1]">
              Learn Smarter,{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-600 to-purple-700">
                Remember Better
              </span>
            </h1>

            <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto lg:mx-0 leading-relaxed">
              Build custom flashcard decks, organize your coursework by subject,
              practice with interactive flip cards, and test mastery with instant
              multiple-choice quizzes.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5 pt-2">
              <Link
                to={isAuthenticated ? '/dashboard' : '/register'}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-2xl bg-violet-600 text-white font-semibold text-base hover:bg-violet-700 shadow-lg shadow-violet-200 transition-all hover:-translate-y-0.5"
              >
                Get Started
                <ArrowRight className="w-4.5 h-4.5" />
              </Link>
              <a
                href="#features"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-white border border-violet-200 text-slate-700 font-semibold text-base hover:bg-violet-50 transition"
              >
                Explore Features
              </a>
            </div>

            <div className="pt-4 flex flex-wrap items-center justify-center lg:justify-start gap-x-6 gap-y-2 text-xs sm:text-sm font-medium text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-violet-600" />
                Subject-organized decks
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-violet-600" />
                3D flip study mode
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-violet-600" />
                Auto-generated quizzes
              </span>
            </div>
          </div>

          {/* Interactive Hero Preview Card */}
          <div className="lg:col-span-5">
            <div className="bg-white/70 backdrop-blur-sm border border-violet-100 rounded-3xl p-5 shadow-xl shadow-violet-100/70">
              <div className="flex items-center justify-between mb-4">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-100 text-violet-700 text-xs font-bold">
                  <span className="w-2 h-2 rounded-full bg-violet-600" />
                  Computer Science
                </span>
                <span className="text-xs font-semibold text-slate-400">
                  Interactive Preview
                </span>
              </div>

              <button
                type="button"
                onClick={() => setHeroFlipped((prev) => !prev)}
                className="w-full text-left perspective-1200 cursor-pointer group"
                aria-label="Flip sample flashcard"
              >
                <div
                  className={`relative w-full h-56 transition-transform duration-500 preserve-3d ${
                    heroFlipped ? 'rotate-y-180' : ''
                  }`}
                >
                  {/* Front */}
                  <div className="absolute inset-0 backface-hidden rounded-2xl bg-gradient-to-br from-white to-violet-50/80 border border-violet-200 p-6 flex flex-col justify-between shadow-sm">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-violet-600">
                      Question
                    </span>
                    <p className="text-lg font-bold text-slate-900 leading-snug">
                      Why does spaced repetition improve long-term memory retention?
                    </p>
                    <div className="flex items-center justify-between text-xs font-semibold text-violet-600">
                      <span>Click card to reveal answer</span>
                      <RotateCw className="w-4 h-4 group-hover:rotate-90 transition-transform" />
                    </div>
                  </div>

                  {/* Back */}
                  <div className="absolute inset-0 backface-hidden rotate-y-180 rounded-2xl bg-gradient-to-br from-violet-600 to-purple-700 text-white p-6 flex flex-col justify-between shadow-md">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-violet-200">
                      Answer
                    </span>
                    <p className="text-sm sm:text-base font-medium leading-relaxed text-violet-50">
                      Reviewing information at increasing intervals forces active
                      recall right before forgetting occurs, strengthening neural
                      pathways.
                    </p>
                    <div className="flex items-center justify-between text-xs font-semibold text-violet-200">
                      <span>Click to flip back</span>
                      <RotateCw className="w-4 h-4" />
                    </div>
                  </div>
                </div>
              </button>

              <div className="mt-4 flex items-center justify-between gap-2 text-xs font-semibold">
                <span className="px-3 py-1.5 rounded-xl bg-amber-50 text-amber-700 border border-amber-200">
                  Need Practice
                </span>
                <span className="text-slate-400">Try clicking the card above</span>
                <span className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Known
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-18 bg-white border-y border-violet-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs font-bold uppercase tracking-widest text-violet-600 mb-2">
              Built for Effective Studying
            </p>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900">
              Everything you need to master any subject
            </h2>
            <p className="mt-3 text-slate-600 text-sm sm:text-base">
              Designed for students who want clean organization, fast recall
              sessions, and measurable progress without clutter.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map(({ icon: Icon, title, description }) => (
              <div
                key={title}
                className="rounded-3xl bg-[#FAF8FF] border border-violet-100 p-6 hover:bg-white hover:shadow-lg hover:shadow-violet-100/70 hover:border-violet-200 transition-all duration-200"
              >
                <div className="w-12 h-12 rounded-2xl bg-violet-100 text-violet-600 flex items-center justify-center mb-4">
                  <Icon className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-2">{title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-18 bg-[#FAF8FF]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-xl mx-auto mb-12">
            <p className="text-xs font-bold uppercase tracking-widest text-violet-600 mb-2">
              Simple Workflow
            </p>
            <h2 className="text-3xl font-extrabold text-slate-900">
              From notes to exam readiness in 3 steps
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                step: '01',
                title: 'Create Subjects & Cards',
                desc: 'Add your courses and build concise question-and-answer flashcards in seconds.',
              },
              {
                step: '02',
                title: 'Study with 3D Flip Cards',
                desc: 'Review cards one at a time, shuffle your deck, and mark what you know or need to revisit.',
              },
              {
                step: '03',
                title: 'Quiz & Track Mastery',
                desc: 'Generate multiple-choice quizzes and monitor your progress and study history over time.',
              },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-3xl bg-white border border-violet-100 p-6 shadow-sm"
              >
                <span className="inline-flex items-center justify-center px-3 py-1 rounded-xl bg-violet-100 text-violet-700 text-xs font-extrabold mb-4">
                  Step {item.step}
                </span>
                <h3 className="text-lg font-bold text-slate-900 mb-2">
                  {item.title}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>

          <div className="mt-12 rounded-3xl bg-gradient-to-r from-violet-600 to-purple-700 p-8 sm:p-10 text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl shadow-violet-200">
            <div>
              <h3 className="text-2xl sm:text-3xl font-extrabold">
                Ready to boost your retention?
              </h3>
              <p className="text-violet-100 text-sm sm:text-base mt-1.5">
                Create your free study workspace and build your first deck today.
              </p>
            </div>
            <Link
              to={isAuthenticated ? '/dashboard' : '/register'}
              className="shrink-0 inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-white text-violet-700 font-bold text-sm hover:bg-violet-50 transition shadow-md"
            >
              Get Started Now
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto bg-white border-t border-violet-100 py-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <BrandLogo to="/" size="sm" />
            <span className="text-xs text-slate-400">
              CodeAlpha App Development Internship Project
            </span>
          </div>

          <div className="flex items-center gap-6 text-sm font-medium text-slate-500">
            <a href="#features" className="hover:text-violet-700 transition">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-violet-700 transition">
              How It Works
            </a>
            <Link to="/login" className="hover:text-violet-700 transition">
              Log In
            </Link>
            <Link to="/register" className="hover:text-violet-700 transition">
              Sign Up
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
