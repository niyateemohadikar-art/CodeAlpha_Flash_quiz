import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  RotateCcw,
  RotateCw,
  Shuffle,
  Sparkles,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { getFlashcards } from '../services/flashcardsService'
import { getSubjects } from '../services/subjectsService'
import {
  createStudySession,
  getStudyProgress,
  recordCardStudy,
} from '../services/studyService'
import LoadingSpinner from '../components/ui/LoadingSpinner'
import ErrorBanner from '../components/ui/ErrorBanner'
import EmptyState from '../components/ui/EmptyState'

function shuffleArray(items) {
  const arr = [...items]
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

export default function StudyModePage() {
  const { user } = useAuth()
  const [allCards, setAllCards] = useState([])
  const [subjects, setSubjects] = useState([])
  const [progressMap, setProgressMap] = useState(new Map())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Deck filters & order
  const [selectedSubject, setSelectedSubject] = useState('all')
  const [deckFilter, setDeckFilter] = useState('all') // all | need_practice | unstudied | known
  const [deck, setDeck] = useState([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isFlipped, setIsFlipped] = useState(false)
  const [savingMark, setSavingMark] = useState(false)
  const [sessionResults, setSessionResults] = useState({}) // { [cardId]: 'known' | 'need_practice' }
  const [sessionComplete, setSessionComplete] = useState(false)
  const sessionStartRef = useRef(Date.now())

  const loadStudyData = useCallback(async () => {
    if (!user?.id) return
    try {
      setLoading(true)
      setError('')
      const [cardsData, subjectsData, progressData] = await Promise.all([
        getFlashcards(user.id),
        getSubjects(user.id),
        getStudyProgress(user.id),
      ])
      setAllCards(cardsData)
      setSubjects(subjectsData)
      setProgressMap(new Map(progressData.map((p) => [p.flashcard_id, p])))
    } catch (err) {
      setError(err.message || 'Could not load study cards.')
    } finally {
      setLoading(false)
    }
  }, [user?.id])

  useEffect(() => {
    loadStudyData()
  }, [loadStudyData])

  // Filter helper using latest cards & progressMap
  const getFilteredCards = useCallback(
    (subjectFilter, statusFilter, cardsSource = allCards, pMap = progressMap) => {
      return cardsSource.filter((card) => {
        if (subjectFilter !== 'all' && card.subject_id !== subjectFilter) {
          return false
        }
        const status = pMap.get(card.id)?.status || 'unstudied'
        if (statusFilter !== 'all' && status !== statusFilter) {
          return false
        }
        return true
      })
    },
    [allCards, progressMap]
  )

  const initializeDeck = useCallback((cardsList) => {
    setDeck(cardsList)
    setCurrentIndex(0)
    setIsFlipped(false)
    setSessionResults({})
    setSessionComplete(false)
    sessionStartRef.current = Date.now()
  }, [])

  // Build initial deck once data finishes loading
  const initializedRef = useRef(false)
  useEffect(() => {
    if (!loading && !initializedRef.current) {
      initializedRef.current = true
      initializeDeck(getFilteredCards(selectedSubject, deckFilter))
    }
  }, [loading, initializeDeck, getFilteredCards, selectedSubject, deckFilter])

  const handleSubjectChange = (nextSubject) => {
    setSelectedSubject(nextSubject)
    initializeDeck(getFilteredCards(nextSubject, deckFilter))
  }

  const handleStatusFilterChange = (nextFilter) => {
    setDeckFilter(nextFilter)
    initializeDeck(getFilteredCards(selectedSubject, nextFilter))
  }

  const currentCard = deck[currentIndex] ?? null

  const handleFlip = useCallback(() => {
    setIsFlipped((prev) => !prev)
  }, [])

  const handleNext = useCallback(() => {
    if (currentIndex < deck.length - 1) {
      setIsFlipped(false)
      setCurrentIndex((prev) => prev + 1)
    }
  }, [currentIndex, deck.length])

  const handlePrev = useCallback(() => {
    if (currentIndex > 0) {
      setIsFlipped(false)
      setCurrentIndex((prev) => prev - 1)
    }
  }, [currentIndex])

  // Keyboard shortcuts for fast studying
  useEffect(() => {
    const onKeyDown = (e) => {
      if (
        e.target.tagName === 'INPUT' ||
        e.target.tagName === 'TEXTAREA' ||
        e.target.tagName === 'SELECT'
      ) {
        return
      }
      if (e.code === 'Space') {
        e.preventDefault()
        handleFlip()
      } else if (e.code === 'ArrowRight') {
        handleNext()
      } else if (e.code === 'ArrowLeft') {
        handlePrev()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleFlip, handleNext, handlePrev])

  const handleShuffle = () => {
    setDeck((prev) => shuffleArray(prev))
    setCurrentIndex(0)
    setIsFlipped(false)
    setSessionComplete(false)
  }

  const handleRestartDeck = (onlyPractice = false) => {
    const source = onlyPractice
      ? deck.filter((c) => sessionResults[c.id] === 'need_practice')
      : getFilteredCards(selectedSubject, deckFilter)
    initializeDeck(source)
  }

  const finishAndLogSession = async (resultsMap, totalReviewedCards) => {
    setSessionComplete(true)
    const entries = Object.values(resultsMap)
    if (entries.length === 0) return

    const knownInSession = entries.filter((s) => s === 'known').length
    const totalCount = totalReviewedCards || entries.length
    const scorePct = Math.round((knownInSession / totalCount) * 100)
    const durationSec = Math.round((Date.now() - sessionStartRef.current) / 1000)

    try {
      await createStudySession({
        userId: user.id,
        subjectId: selectedSubject !== 'all' ? selectedSubject : null,
        mode: 'study',
        totalCards: totalCount,
        correctCount: knownInSession,
        scorePercentage: scorePct,
        durationSeconds: durationSec,
      })
    } catch (err) {
      console.error('Failed to log study session:', err.message)
    }
  }

  const handleMarkStatus = async (status) => {
    if (!currentCard || savingMark) return

    try {
      setSavingMark(true)
      const updatedProgress = await recordCardStudy({
        userId: user.id,
        flashcardId: currentCard.id,
        status,
        mode: 'study',
        isCorrect: status === 'known',
      })

      setProgressMap((prev) => {
        const next = new Map(prev)
        next.set(currentCard.id, updatedProgress)
        return next
      })

      const nextResults = { ...sessionResults, [currentCard.id]: status }
      setSessionResults(nextResults)

      if (currentIndex < deck.length - 1) {
        setIsFlipped(false)
        setCurrentIndex((prev) => prev + 1)
      } else {
        await finishAndLogSession(nextResults, deck.length)
      }
    } catch (err) {
      setError(err.message || 'Could not save study progress.')
    } finally {
      setSavingMark(false)
    }
  }

  const reviewedCount = Object.keys(sessionResults).length
  const knownSessionCount = Object.values(sessionResults).filter(
    (s) => s === 'known'
  ).length
  const practiceSessionCount = Object.values(sessionResults).filter(
    (s) => s === 'need_practice'
  ).length
  const progressPercent =
    deck.length > 0
      ? Math.round(((currentIndex + (sessionComplete ? 1 : 0)) / deck.length) * 100)
      : 0

  if (loading) {
    return <LoadingSpinner label="Preparing your study deck..." />
  }

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Header & Deck Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Study Mode
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Flip cards to test active recall, then mark each card as Known or Need Practice.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedSubject}
            onChange={(e) => handleSubjectChange(e.target.value)}
            aria-label="Study subject filter"
            className="rounded-xl border border-violet-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-violet-500/30"
          >
            <option value="all">All Subjects</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <select
            value={deckFilter}
            onChange={(e) => handleStatusFilterChange(e.target.value)}
            aria-label="Study status filter"
            className="rounded-xl border border-violet-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-violet-500/30"
          >
            <option value="all">All Cards</option>
            <option value="need_practice">Need Practice</option>
            <option value="unstudied">Unstudied Only</option>
            <option value="known">Known Cards</option>
          </select>

          <button
            type="button"
            onClick={handleShuffle}
            disabled={deck.length < 2}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-violet-200 text-sm font-semibold text-violet-700 hover:bg-violet-50 transition cursor-pointer disabled:opacity-50"
          >
            <Shuffle className="w-4 h-4" />
            Shuffle
          </button>
        </div>
      </div>

      <ErrorBanner message={error} onRetry={loadStudyData} />

      {allCards.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No flashcards available to study"
          description="Create at least one flashcard in your library before starting Study Mode."
          action={
            <Link
              to="/flashcards"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-violet-600 text-white text-sm font-semibold hover:bg-violet-700 transition"
            >
              <Plus className="w-4 h-4" />
              Create Flashcards
            </Link>
          }
        />
      ) : deck.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="No cards match this filter"
          description="Try switching back to All Cards or choosing a different subject."
          action={
            <button
              type="button"
              onClick={() => {
                setSelectedSubject('all')
                setDeckFilter('all')
                initializeDeck(getFilteredCards('all', 'all'))
              }}
              className="px-4 py-2.5 rounded-xl bg-violet-600 text-white text-sm font-semibold hover:bg-violet-700 transition cursor-pointer"
            >
              Show All Cards
            </button>
          }
        />
      ) : sessionComplete ? (
        <div className="max-w-xl mx-auto rounded-3xl bg-white border border-violet-100 p-8 text-center shadow-lg shadow-violet-100/60 space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900">
              Study Session Complete!
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              You reviewed {reviewedCount} {reviewedCount === 1 ? 'card' : 'cards'} in this session.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 pt-2">
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4">
              <p className="text-2xl font-extrabold text-emerald-700">
                {knownSessionCount}
              </p>
              <p className="text-xs font-semibold text-emerald-600 mt-0.5">
                Marked as Known
              </p>
            </div>
            <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4">
              <p className="text-2xl font-extrabold text-amber-700">
                {practiceSessionCount}
              </p>
              <p className="text-xs font-semibold text-amber-600 mt-0.5">
                Need Practice
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            {practiceSessionCount > 0 && (
              <button
                type="button"
                onClick={() => handleRestartDeck(true)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-amber-500 text-white text-sm font-semibold hover:bg-amber-600 transition cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Practice Missed ({practiceSessionCount})
              </button>
            )}
            <button
              type="button"
              onClick={() => handleRestartDeck(false)}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-violet-600 text-white text-sm font-semibold hover:bg-violet-700 transition cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Study Deck Again
            </button>
            <Link
              to="/quiz"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-violet-200 text-violet-700 text-sm font-semibold hover:bg-violet-50 transition"
            >
              Take Quiz
            </Link>
          </div>
        </div>
      ) : (
        <div className="max-w-3xl mx-auto space-y-5">
          {/* Study Progress Bar */}
          <div className="rounded-2xl bg-white border border-violet-100 p-4 shadow-xs space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
              <span className="text-slate-700">
                Card <span className="text-violet-700 font-bold">{currentIndex + 1}</span> of{' '}
                {deck.length}
              </span>
              <div className="flex items-center gap-3">
                <span className="text-emerald-600">Known: {knownSessionCount}</span>
                <span className="text-amber-600">
                  Practice: {practiceSessionCount}
                </span>
                <span className="text-violet-700">{progressPercent}%</span>
              </div>
            </div>
            <div className="w-full h-2.5 rounded-full bg-violet-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-violet-600 to-purple-500 transition-all duration-300"
                style={{ width: `${Math.max(4, progressPercent)}%` }}
              />
            </div>
          </div>

          {/* 3D Flip Card */}
          <div className="perspective-1200">
            <div
              onClick={handleFlip}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleFlip()
              }}
              aria-label="Flip flashcard"
              className={`relative w-full min-h-[300px] sm:min-h-[340px] transition-transform duration-500 preserve-3d cursor-pointer ${
                isFlipped ? 'rotate-y-180' : ''
              }`}
            >
              {/* Front Face (Question) */}
              <div className="absolute inset-0 backface-hidden rounded-3xl bg-white border border-violet-200/80 shadow-xl shadow-violet-100/70 p-6 sm:p-9 flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-50 border border-violet-100 text-xs font-bold text-violet-700">
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{
                        backgroundColor: currentCard.subject?.color || '#7C3AED',
                      }}
                    />
                    {currentCard.subject?.name || 'General'}
                  </span>
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Question • {currentCard.difficulty}
                  </span>
                </div>

                <div className="my-auto py-4 text-center">
                  <p className="text-xl sm:text-2xl font-bold text-slate-900 leading-relaxed whitespace-pre-line">
                    {currentCard.question}
                  </p>
                </div>

                <div className="flex items-center justify-between text-xs font-semibold text-violet-600">
                  <span>Click card or press Space to flip</span>
                  <RotateCw className="w-4 h-4" />
                </div>
              </div>

              {/* Back Face (Answer) */}
              <div className="absolute inset-0 backface-hidden rotate-y-180 rounded-3xl bg-gradient-to-br from-violet-600 via-violet-700 to-purple-800 text-white shadow-xl shadow-violet-200 p-6 sm:p-9 flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-3 py-1 rounded-full bg-white/15 text-xs font-bold text-violet-100">
                    {currentCard.subject?.name || 'General'}
                  </span>
                  <span className="text-xs font-bold uppercase tracking-wider text-violet-200">
                    Answer
                  </span>
                </div>

                <div className="my-auto py-4 text-center">
                  <p className="text-lg sm:text-xl font-medium text-white leading-relaxed whitespace-pre-line">
                    {currentCard.answer}
                  </p>
                </div>

                <div className="flex items-center justify-between text-xs font-semibold text-violet-200">
                  <span>Click card to view question</span>
                  <RotateCw className="w-4 h-4" />
                </div>
              </div>
            </div>
          </div>

          {/* Card Controls */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 w-full sm:w-auto">
              <button
                type="button"
                onClick={handlePrev}
                disabled={currentIndex === 0}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-violet-200 text-sm font-semibold text-slate-700 hover:bg-violet-50 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ArrowLeft className="w-4 h-4" />
                Previous
              </button>

              <button
                type="button"
                onClick={handleFlip}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-violet-100 text-violet-800 text-sm font-semibold hover:bg-violet-200 transition cursor-pointer"
              >
                {isFlipped ? (
                  <>
                    <EyeOff className="w-4 h-4" />
                    Hide Answer
                  </>
                ) : (
                  <>
                    <Eye className="w-4 h-4" />
                    Show Answer
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleNext}
                disabled={currentIndex >= deck.length - 1}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-violet-200 text-sm font-semibold text-slate-700 hover:bg-violet-50 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Next
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-2.5 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => handleMarkStatus('need_practice')}
                disabled={savingMark}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm font-semibold hover:bg-amber-100 transition cursor-pointer disabled:opacity-60"
              >
                {savingMark && <Loader2 className="w-4 h-4 animate-spin" />}
                Need Practice
              </button>
              <button
                type="button"
                onClick={() => handleMarkStatus('known')}
                disabled={savingMark}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-violet-600 text-white text-sm font-semibold hover:bg-violet-700 shadow-sm shadow-violet-200 transition cursor-pointer disabled:opacity-60"
              >
                {savingMark ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-4 h-4" />
                )}
                Known
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
