import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Layers,
  Loader2,
  Save,
  Target,
  TrendingUp,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { getFlashcards } from '../services/flashcardsService'
import { getStudyProgress, getStudySessions } from '../services/studyService'
import { SUBJECT_COLORS } from '../services/subjectsService'
import StatCard from '../components/ui/StatCard'
import LoadingSpinner from '../components/ui/LoadingSpinner'
import ErrorBanner from '../components/ui/ErrorBanner'

function formatDuration(seconds) {
  if (!seconds || seconds < 60) return `${seconds || 0}s`
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins}m ${secs}s`
}

function formatDate(isoString) {
  if (!isoString) return '—'
  return new Date(isoString).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export default function ProfilePage() {
  const { user, profile, updateProfile } = useAuth()
  const [flashcards, setFlashcards] = useState([])
  const [progressRows, setProgressRows] = useState([])
  const [sessions, setSessions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Profile form state
  const [fullName, setFullName] = useState('')
  const [dailyGoal, setDailyGoal] = useState(20)
  const [avatarColor, setAvatarColor] = useState('#7C3AED')
  const [savingProfile, setSavingProfile] = useState(false)
  const [saveMessage, setSaveMessage] = useState('')
  const [profileError, setProfileError] = useState('')

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || '')
      setDailyGoal(profile.daily_goal || 20)
      setAvatarColor(profile.avatar_color || '#7C3AED')
    }
  }, [profile])

  const loadProfileData = useCallback(async () => {
    if (!user?.id) return
    try {
      setLoading(true)
      setError('')
      const [cardsData, progressData, sessionsData] = await Promise.all([
        getFlashcards(user.id),
        getStudyProgress(user.id),
        getStudySessions(user.id, 30),
      ])
      setFlashcards(cardsData)
      setProgressRows(progressData)
      setSessions(sessionsData)
    } catch (err) {
      setError(err.message || 'Failed to load profile statistics.')
    } finally {
      setLoading(false)
    }
  }, [user?.id])

  useEffect(() => {
    loadProfileData()
  }, [loadProfileData])

  const analytics = useMemo(() => {
    const progressMap = new Map(progressRows.map((p) => [p.flashcard_id, p]))
    const completedCards = flashcards.filter(
      (c) => progressMap.get(c.id)?.status === 'known'
    )
    const needPracticeCards = flashcards.filter(
      (c) => progressMap.get(c.id)?.status === 'need_practice'
    )
    const totalReviews = progressRows.reduce(
      (sum, row) => sum + (row.times_studied || 0),
      0
    )

    const quizSessions = sessions.filter((s) => s.mode === 'quiz')
    const avgQuizScore =
      quizSessions.length > 0
        ? Math.round(
            quizSessions.reduce((sum, s) => sum + (s.score_percentage || 0), 0) /
              quizSessions.length
          )
        : 0

    const masteryRate =
      flashcards.length > 0
        ? Math.round((completedCards.length / flashcards.length) * 100)
        : 0

    // Cards studied today toward daily goal
    const todayPrefix = new Date().toISOString().slice(0, 10)
    const studiedToday = progressRows.filter((p) =>
      p.last_studied_at?.startsWith(todayPrefix)
    ).length

    return {
      progressMap,
      completedCards,
      needPracticeCount: needPracticeCards.length,
      totalReviews,
      quizCount: quizSessions.length,
      avgQuizScore,
      masteryRate,
      studiedToday,
    }
  }, [flashcards, progressRows, sessions])

  const handleSaveProfile = async (e) => {
    e.preventDefault()
    if (!fullName.trim()) {
      setProfileError('Full name is required.')
      return
    }
    const goalNum = Number(dailyGoal)
    if (!Number.isInteger(goalNum) || goalNum < 1 || goalNum > 500) {
      setProfileError('Daily goal must be a whole number between 1 and 500.')
      return
    }

    try {
      setSavingProfile(true)
      setProfileError('')
      setSaveMessage('')
      await updateProfile({
        full_name: fullName.trim(),
        daily_goal: goalNum,
        avatar_color: avatarColor,
      })
      setSaveMessage('Profile updated successfully.')
    } catch (err) {
      setProfileError(err.message || 'Could not update profile.')
    } finally {
      setSavingProfile(false)
    }
  }

  if (loading) {
    return <LoadingSpinner label="Loading your profile and analytics..." />
  }

  const goalProgressPct = Math.min(
    100,
    Math.round((analytics.studiedToday / (profile?.daily_goal || 20)) * 100)
  )

  return (
    <div className="space-y-8 animate-fade-up">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
          Profile &amp; Progress
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Review your learning statistics, completed flashcards, and study history.
        </p>
      </div>

      <ErrorBanner message={error} onRetry={loadProfileData} />

      {/* Top Learning Statistics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
        <StatCard
          title="Completed Cards"
          value={analytics.completedCards.length}
          subtitle={`Out of ${flashcards.length} total cards`}
          icon={CheckCircle2}
          accentClass="bg-emerald-100 text-emerald-600"
        />
        <StatCard
          title="Mastery Rate"
          value={`${analytics.masteryRate}%`}
          subtitle={`${analytics.needPracticeCount} cards need practice`}
          icon={TrendingUp}
          accentClass="bg-violet-100 text-violet-600"
        />
        <StatCard
          title="Average Quiz Score"
          value={`${analytics.avgQuizScore}%`}
          subtitle={`${analytics.quizCount} quizzes completed`}
          icon={Award}
          accentClass="bg-purple-100 text-purple-600"
        />
        <StatCard
          title="Total Card Reviews"
          value={analytics.totalReviews}
          subtitle={`${sessions.length} logged sessions`}
          icon={BookOpen}
          accentClass="bg-indigo-100 text-indigo-600"
        />
      </div>

      {/* Profile Settings + Daily Goal */}
      <div className="grid lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSaveProfile}
          className="lg:col-span-7 rounded-3xl bg-white border border-violet-100 p-6 shadow-sm space-y-5"
        >
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Account Preferences
            </h2>
            <p className="text-xs text-slate-500">
              Personalize your display name, avatar badge, and daily study goal.
            </p>
          </div>

          {profileError && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-sm text-rose-700 font-medium">
              {profileError}
            </div>
          )}

          {saveMessage && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-sm text-emerald-700 font-medium">
              {saveMessage}
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="profile-name"
                className="block text-sm font-semibold text-slate-700 mb-1.5"
              >
                Full Name
              </label>
              <input
                id="profile-name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-xl border border-violet-200 bg-[#FAF8FF] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-500"
              />
            </div>

            <div>
              <label
                htmlFor="profile-email"
                className="block text-sm font-semibold text-slate-700 mb-1.5"
              >
                Email Address
              </label>
              <input
                id="profile-email"
                type="email"
                value={user?.email || ''}
                disabled
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-500 cursor-not-allowed"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 items-end">
            <div>
              <label
                htmlFor="profile-goal"
                className="block text-sm font-semibold text-slate-700 mb-1.5"
              >
                Daily Card Goal
              </label>
              <input
                id="profile-goal"
                type="number"
                min={1}
                max={500}
                value={dailyGoal}
                onChange={(e) => setDailyGoal(e.target.value)}
                className="w-full rounded-xl border border-violet-200 bg-[#FAF8FF] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-500"
              />
            </div>

            <div>
              <span className="block text-sm font-semibold text-slate-700 mb-2">
                Avatar Color
              </span>
              <div className="flex items-center gap-2.5 pb-1.5">
                {SUBJECT_COLORS.slice(0, 6).map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setAvatarColor(c)}
                    aria-label={`Select avatar color ${c}`}
                    className={`w-6 h-6 rounded-full transition cursor-pointer ${
                      avatarColor === c
                        ? 'ring-2 ring-offset-2 ring-violet-600 scale-110'
                        : 'opacity-80 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={savingProfile}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-violet-600 text-white text-sm font-semibold hover:bg-violet-700 shadow-sm shadow-violet-200 transition cursor-pointer disabled:opacity-60"
            >
              {savingProfile ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              Save Preferences
            </button>
          </div>
        </form>

        {/* Daily Goal Progress Card */}
        <div className="lg:col-span-5 rounded-3xl bg-gradient-to-br from-violet-600 to-purple-700 text-white p-6 shadow-lg shadow-violet-200 flex flex-col justify-between">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs font-bold mb-4">
              <Target className="w-3.5 h-3.5" />
              Today&apos;s Study Target
            </div>
            <h2 className="text-2xl font-extrabold">
              {analytics.studiedToday} / {profile?.daily_goal || 20} cards today
            </h2>
            <p className="text-violet-100 text-sm mt-1.5">
              {goalProgressPct >= 100
                ? 'Daily goal reached! Amazing consistency.'
                : 'Keep reviewing cards in Study Mode or Quiz Mode to hit your daily target.'}
            </p>
          </div>

          <div className="mt-6 space-y-2">
            <div className="flex justify-between text-xs font-semibold text-violet-100">
              <span>Daily Completion</span>
              <span>{goalProgressPct}%</span>
            </div>
            <div className="w-full h-3 rounded-full bg-white/20 overflow-hidden">
              <div
                className="h-full rounded-full bg-white transition-all duration-500"
                style={{ width: `${goalProgressPct}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Completed Cards & Study History */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Completed (Known) Cards */}
        <div className="lg:col-span-6 rounded-3xl bg-white border border-violet-100 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Completed Cards ({analytics.completedCards.length})
              </h2>
              <p className="text-xs text-slate-500">
                Flashcards you have marked as Known
              </p>
            </div>
            <Link
              to="/study"
              className="text-xs font-semibold text-violet-600 hover:text-violet-700"
            >
              Review Deck
            </Link>
          </div>

          {analytics.completedCards.length === 0 ? (
            <div className="rounded-2xl bg-[#FAF8FF] border border-dashed border-violet-200 p-8 text-center">
              <Layers className="w-8 h-8 text-violet-400 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-700">
                No completed cards yet
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Mark flashcards as Known in Study Mode or answer them correctly in Quiz Mode.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
              {analytics.completedCards.map((card) => {
                const prog = analytics.progressMap.get(card.id)
                return (
                  <div
                    key={card.id}
                    className="rounded-2xl border border-emerald-100 bg-emerald-50/40 p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-bold text-violet-700">
                        {card.subject?.name || 'General'}
                      </span>
                      <span className="text-[11px] font-medium text-slate-500">
                        Reviewed {prog?.times_studied || 1}x •{' '}
                        {formatDate(prog?.last_studied_at)}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-slate-900 line-clamp-2">
                      {card.question}
                    </p>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Study & Quiz History */}
        <div className="lg:col-span-6 rounded-3xl bg-white border border-violet-100 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Study History
              </h2>
              <p className="text-xs text-slate-500">
                Your recent Study Mode and Quiz Mode sessions
              </p>
            </div>
            <Clock className="w-4.5 h-4.5 text-violet-500" />
          </div>

          {sessions.length === 0 ? (
            <div className="rounded-2xl bg-[#FAF8FF] border border-dashed border-violet-200 p-8 text-center">
              <Clock className="w-8 h-8 text-violet-400 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-700">
                No study history yet
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Complete a study deck or quiz to track your session history here.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
              {sessions.map((session) => (
                <div
                  key={session.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-violet-100 bg-[#FAF8FF] p-3.5"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold uppercase ${
                          session.mode === 'quiz'
                            ? 'bg-purple-100 text-purple-700'
                            : 'bg-violet-100 text-violet-700'
                        }`}
                      >
                        {session.mode}
                      </span>
                      <span className="text-sm font-bold text-slate-900 truncate">
                        {session.subject?.name || 'All Subjects'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      {session.correct_count}/{session.total_cards}{' '}
                      {session.mode === 'quiz' ? 'correct' : 'known'} •{' '}
                      {formatDuration(session.duration_seconds)} •{' '}
                      {formatDate(session.created_at)}
                    </p>
                  </div>

                  <span
                    className={`px-3 py-1 rounded-xl text-xs font-extrabold shrink-0 ${
                      session.score_percentage >= 80
                        ? 'bg-emerald-100 text-emerald-700'
                        : session.score_percentage >= 50
                        ? 'bg-violet-100 text-violet-700'
                        : 'bg-amber-100 text-amber-700'
                    }`}
                  >
                    {session.score_percentage}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
