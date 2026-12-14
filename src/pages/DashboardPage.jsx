import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BookOpen,
  BrainCircuit,
  CheckCircle2,
  Clock,
  FolderKanban,
  Layers,
  Plus,
  Sparkles,
  TrendingUp,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { createFlashcard, getFlashcards } from '../services/flashcardsService'
import { createSubject, getSubjects } from '../services/subjectsService'
import { getStudyProgress, getStudySessions } from '../services/studyService'
import StatCard from '../components/ui/StatCard'
import LoadingSpinner from '../components/ui/LoadingSpinner'
import ErrorBanner from '../components/ui/ErrorBanner'
import EmptyState from '../components/ui/EmptyState'
import FlashcardFormModal from '../components/flashcards/FlashcardFormModal'

export default function DashboardPage() {
  const { user, profile } = useAuth()
  const [flashcards, setFlashcards] = useState([])
  const [subjects, setSubjects] = useState([])
  const [progressRows, setProgressRows] = useState([])
  const [sessions, setSessions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [createOpen, setCreateOpen] = useState(false)

  const loadDashboard = useCallback(async () => {
    if (!user?.id) return
    try {
      setLoading(true)
      setError('')
      const [cardsData, subjectsData, progressData, sessionsData] =
        await Promise.all([
          getFlashcards(user.id),
          getSubjects(user.id),
          getStudyProgress(user.id),
          getStudySessions(user.id, 5),
        ])
      setFlashcards(cardsData)
      setSubjects(subjectsData)
      setProgressRows(progressData)
      setSessions(sessionsData)
    } catch (err) {
      setError(err.message || 'Unable to load dashboard data.')
    } finally {
      setLoading(false)
    }
  }, [user?.id])

  useEffect(() => {
    loadDashboard()
  }, [loadDashboard])

  const stats = useMemo(() => {
    const totalCards = flashcards.length
    const totalSubjects = subjects.length
    const progressMap = new Map(progressRows.map((p) => [p.flashcard_id, p]))
    const studiedCount = flashcards.filter((c) => progressMap.has(c.id)).length
    const knownCount = flashcards.filter(
      (c) => progressMap.get(c.id)?.status === 'known'
    ).length
    const learningProgress =
      totalCards > 0 ? Math.round((knownCount / totalCards) * 100) : 0

    return {
      totalCards,
      totalSubjects,
      studiedCount,
      knownCount,
      learningProgress,
      progressMap,
    }
  }, [flashcards, subjects, progressRows])

  const recentFlashcards = useMemo(() => flashcards.slice(0, 5), [flashcards])

  const displayName =
    profile?.full_name ||
    user?.user_metadata?.full_name ||
    user?.email?.split('@')[0] ||
    'Student'

  const handleCreateFlashcard = async (values) => {
    const created = await createFlashcard({
      userId: user.id,
      ...values,
    })
    setFlashcards((prev) => [created, ...prev])
  }

  const handleCreateSubject = async (values) => {
    const created = await createSubject({
      userId: user.id,
      ...values,
    })
    setSubjects((prev) =>
      [...prev, created].sort((a, b) => a.name.localeCompare(b.name))
    )
    return created
  }

  if (loading) {
    return <LoadingSpinner label="Loading your learning dashboard..." />
  }

  return (
    <div className="space-y-8 animate-fade-up">
      {/* Header Banner */}
      <div className="rounded-3xl bg-gradient-to-br from-white via-white to-violet-50 border border-violet-100 p-6 sm:p-8 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-100 text-violet-700 text-xs font-bold mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            Daily Study Workspace
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Welcome back, {displayName}!
          </h1>
          <p className="text-sm sm:text-base text-slate-500 mt-1">
            {stats.totalCards === 0
              ? 'Create your first flashcard deck to kick off your active recall practice.'
              : `You have mastered ${stats.knownCount} of ${stats.totalCards} flashcards across ${stats.totalSubjects} ${
                  stats.totalSubjects === 1 ? 'subject' : 'subjects'
                }.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-violet-600 text-white text-sm font-semibold hover:bg-violet-700 shadow-md shadow-violet-200 transition cursor-pointer"
          >
            <Plus className="w-4.5 h-4.5" />
            Create Flashcard
          </button>
          <Link
            to="/study"
            className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-white border border-violet-200 text-violet-700 text-sm font-semibold hover:bg-violet-50 transition"
          >
            <BookOpen className="w-4 h-4" />
            Study Now
          </Link>
        </div>
      </div>

      <ErrorBanner message={error} onRetry={loadDashboard} />

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
        <StatCard
          title="Total Flashcards"
          value={stats.totalCards}
          subtitle="Saved in your library"
          icon={Layers}
          accentClass="bg-violet-100 text-violet-600"
        />
        <StatCard
          title="Total Subjects"
          value={stats.totalSubjects}
          subtitle="Organized categories"
          icon={FolderKanban}
          accentClass="bg-indigo-100 text-indigo-600"
        />
        <StatCard
          title="Cards Studied"
          value={stats.studiedCount}
          subtitle={`${stats.knownCount} marked as known`}
          icon={CheckCircle2}
          accentClass="bg-emerald-100 text-emerald-600"
        />
        <StatCard
          title="Learning Progress"
          value={`${stats.learningProgress}%`}
          subtitle="Overall deck mastery"
          icon={TrendingUp}
          accentClass="bg-purple-100 text-purple-600"
        />
      </div>

      {/* Mastery Progress Bar + Quick Actions */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-3xl bg-white border border-violet-100 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Recently Created Flashcards
              </h2>
              <p className="text-xs text-slate-500">
                Your latest additions ready for review
              </p>
            </div>
            <Link
              to="/flashcards"
              className="inline-flex items-center gap-1 text-xs font-semibold text-violet-600 hover:text-violet-700"
            >
              View all
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {recentFlashcards.length === 0 ? (
            <EmptyState
              icon={Layers}
              title="No flashcards yet"
              description="Create your first flashcard to start building your personalized study deck."
              action={
                <button
                  type="button"
                  onClick={() => setCreateOpen(true)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-violet-600 text-white text-sm font-semibold hover:bg-violet-700 transition cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Add Flashcard
                </button>
              }
            />
          ) : (
            <div className="space-y-3">
              {recentFlashcards.map((card) => {
                const progress = stats.progressMap.get(card.id)
                return (
                  <div
                    key={card.id}
                    className="rounded-2xl border border-violet-100 bg-[#FAF8FF]/70 p-4 hover:bg-white hover:border-violet-200 transition"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                      <div className="flex items-center gap-2">
                        <span
                          className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-white border border-violet-100 text-slate-700"
                        >
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{
                              backgroundColor: card.subject?.color || '#7C3AED',
                            }}
                          />
                          {card.subject?.name || 'General'}
                        </span>
                        <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                          {card.difficulty}
                        </span>
                      </div>

                      {progress && (
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                            progress.status === 'known'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-amber-50 text-amber-700 border border-amber-200'
                          }`}
                        >
                          {progress.status === 'known'
                            ? 'Known'
                            : 'Need Practice'}
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-bold text-slate-900 line-clamp-1">
                      {card.question}
                    </p>
                    <p className="text-xs text-slate-500 mt-1 line-clamp-1">
                      {card.answer}
                    </p>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 space-y-6">
          {/* Progress Breakdown Card */}
          <div className="rounded-3xl bg-white border border-violet-100 p-6 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900 mb-1">
              Mastery Overview
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              Percentage of flashcards marked as Known
            </p>

            <div className="flex items-end justify-between mb-2">
              <span className="text-3xl font-extrabold text-violet-700">
                {stats.learningProgress}%
              </span>
              <span className="text-xs font-semibold text-slate-500">
                {stats.knownCount} / {stats.totalCards} mastered
              </span>
            </div>

            <div className="w-full h-3 rounded-full bg-violet-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-violet-600 to-purple-500 transition-all duration-500"
                style={{ width: `${stats.learningProgress}%` }}
              />
            </div>

            <div className="grid grid-cols-2 gap-3 mt-5">
              <Link
                to="/study"
                className="flex flex-col gap-1.5 p-3.5 rounded-2xl bg-[#FAF8FF] border border-violet-100 hover:border-violet-300 hover:bg-violet-50/60 transition"
              >
                <BookOpen className="w-5 h-5 text-violet-600" />
                <span className="text-sm font-bold text-slate-900">
                  Study Mode
                </span>
                <span className="text-xs text-slate-500">
                  Flip & review cards
                </span>
              </Link>

              <Link
                to="/quiz"
                className="flex flex-col gap-1.5 p-3.5 rounded-2xl bg-[#FAF8FF] border border-violet-100 hover:border-violet-300 hover:bg-violet-50/60 transition"
              >
                <BrainCircuit className="w-5 h-5 text-violet-600" />
                <span className="text-sm font-bold text-slate-900">
                  Quiz Mode
                </span>
                <span className="text-xs text-slate-500">
                  Test your knowledge
                </span>
              </Link>
            </div>
          </div>

          {/* Recent Sessions Card */}
          <div className="rounded-3xl bg-white border border-violet-100 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-bold text-slate-900">
                Recent Activity
              </h2>
              <Link
                to="/profile"
                className="text-xs font-semibold text-violet-600 hover:text-violet-700"
              >
                History
              </Link>
            </div>

            {sessions.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center bg-[#FAF8FF] rounded-2xl border border-dashed border-violet-200">
                Complete a study session or quiz to see your activity log here.
              </p>
            ) : (
              <div className="space-y-2.5">
                {sessions.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-[#FAF8FF] border border-violet-100"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Clock className="w-4 h-4 text-violet-500 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-800 capitalize truncate">
                          {s.mode} Session • {s.subject?.name || 'All Subjects'}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {s.correct_count}/{s.total_cards}{' '}
                          {s.mode === 'quiz' ? 'correct' : 'known'}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-white border border-violet-100 text-violet-700 shrink-0">
                      {s.score_percentage}%
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <FlashcardFormModal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        onSave={handleCreateFlashcard}
        onCreateSubject={handleCreateSubject}
        subjects={subjects}
      />
    </div>
  )
}
