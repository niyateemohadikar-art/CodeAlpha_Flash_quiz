import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Award,
  BrainCircuit,
  CheckCircle2,
  Play,
  Plus,
  RotateCcw,
  XCircle,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { getFlashcards } from '../services/flashcardsService'
import { getSubjects } from '../services/subjectsService'
import { createStudySession, recordCardStudy } from '../services/studyService'
import LoadingSpinner from '../components/ui/LoadingSpinner'
import ErrorBanner from '../components/ui/ErrorBanner'
import EmptyState from '../components/ui/EmptyState'

function shuffleList(items) {
  const arr = [...items]
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

function buildQuizQuestions(selectedCards, allCards, count) {
  const pool = shuffleList(selectedCards).slice(0, count)

  return pool.map((card) => {
    const correctAnswer = card.answer.trim()
    const seen = new Set([correctAnswer.toLowerCase()])

    // Prefer distractors from the same subject, then any other saved flashcard
    const sameSubjectDistractors = shuffleList(
      allCards.filter(
        (c) => c.id !== card.id && c.subject_id === card.subject_id
      )
    )
    const otherDistractors = shuffleList(
      allCards.filter(
        (c) => c.id !== card.id && c.subject_id !== card.subject_id
      )
    )

    const distractors = []
    for (const candidate of [...sameSubjectDistractors, ...otherDistractors]) {
      const ans = candidate.answer.trim()
      if (!seen.has(ans.toLowerCase())) {
        seen.add(ans.toLowerCase())
        distractors.push(ans)
      }
      if (distractors.length >= 3) break
    }

    const options = shuffleList([correctAnswer, ...distractors])

    return {
      card,
      correctAnswer,
      options,
    }
  })
}

export default function QuizModePage() {
  const { user } = useAuth()
  const [flashcards, setFlashcards] = useState([])
  const [subjects, setSubjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Quiz setup
  const [selectedSubject, setSelectedSubject] = useState('all')
  const [questionCount, setQuestionCount] = useState('10')

  // Active quiz state: 'setup' | 'active' | 'results'
  const [stage, setStage] = useState('setup')
  const [questions, setQuestions] = useState([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [selectedOption, setSelectedOption] = useState(null)
  const [answersLog, setAnswersLog] = useState([])
  const startTimeRef = useRef(Date.now())

  const loadQuizData = useCallback(async () => {
    if (!user?.id) return
    try {
      setLoading(true)
      setError('')
      const [cardsData, subjectsData] = await Promise.all([
        getFlashcards(user.id),
        getSubjects(user.id),
      ])
      setFlashcards(cardsData)
      setSubjects(subjectsData)
    } catch (err) {
      setError(err.message || 'Unable to load flashcards for Quiz Mode.')
    } finally {
      setLoading(false)
    }
  }, [user?.id])

  useEffect(() => {
    loadQuizData()
  }, [loadQuizData])

  const eligibleCards = useMemo(() => {
    if (selectedSubject === 'all') return flashcards
    return flashcards.filter((c) => c.subject_id === selectedSubject)
  }, [flashcards, selectedSubject])

  const distinctAnswerCount = useMemo(() => {
    return new Set(flashcards.map((c) => c.answer.trim().toLowerCase())).size
  }, [flashcards])

  const canStartQuiz = eligibleCards.length >= 1 && distinctAnswerCount >= 2

  const handleStartQuiz = () => {
    if (!canStartQuiz) return
    const targetCount =
      questionCount === 'all'
        ? eligibleCards.length
        : Math.min(Number(questionCount), eligibleCards.length)

    const generated = buildQuizQuestions(eligibleCards, flashcards, targetCount)
    setQuestions(generated)
    setCurrentIndex(0)
    setSelectedOption(null)
    setAnswersLog([])
    startTimeRef.current = Date.now()
    setStage('active')
  }

  const currentQuestion = questions[currentIndex] ?? null

  const handleSelectOption = async (option) => {
    if (selectedOption !== null || !currentQuestion) return

    const isCorrect = option === currentQuestion.correctAnswer
    setSelectedOption(option)

    const entry = {
      card: currentQuestion.card,
      selectedAnswer: option,
      correctAnswer: currentQuestion.correctAnswer,
      isCorrect,
    }
    setAnswersLog((prev) => [...prev, entry])

    try {
      await recordCardStudy({
        userId: user.id,
        flashcardId: currentQuestion.card.id,
        status: isCorrect ? 'known' : 'need_practice',
        mode: 'quiz',
        isCorrect,
      })
    } catch (err) {
      console.error('Could not record quiz progress:', err.message)
    }
  }

  const handleNextQuestion = async () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex((prev) => prev + 1)
      setSelectedOption(null)
      return
    }

    // Finish quiz and save session summary
    setStage('results')
    const correctTotal = answersLog.filter((a) => a.isCorrect).length
    const total = questions.length
    const pct = total > 0 ? Math.round((correctTotal / total) * 100) : 0
    const durationSec = Math.round((Date.now() - startTimeRef.current) / 1000)

    try {
      await createStudySession({
        userId: user.id,
        subjectId: selectedSubject !== 'all' ? selectedSubject : null,
        mode: 'quiz',
        totalCards: total,
        correctCount: correctTotal,
        scorePercentage: pct,
        durationSeconds: durationSec,
      })
    } catch (err) {
      console.error('Could not save quiz session:', err.message)
    }
  }

  const scoreCount = useMemo(
    () => answersLog.filter((a) => a.isCorrect).length,
    [answersLog]
  )
  const scorePercent =
    questions.length > 0 ? Math.round((scoreCount / questions.length) * 100) : 0

  if (loading) {
    return <LoadingSpinner label="Preparing quiz generator..." />
  }

  return (
    <div className="space-y-6 animate-fade-up">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
          Quiz Mode
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Test your knowledge with auto-generated multiple-choice quizzes from your flashcards.
        </p>
      </div>

      <ErrorBanner message={error} onRetry={loadQuizData} />

      {flashcards.length < 2 || distinctAnswerCount < 2 ? (
        <EmptyState
          icon={BrainCircuit}
          title="Add at least 2 flashcards with unique answers"
          description="Quiz Mode generates multiple-choice options from your saved flashcards. Create at least 2 cards with distinct answers to start a quiz."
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
      ) : stage === 'setup' ? (
        <div className="max-w-2xl mx-auto rounded-3xl bg-white border border-violet-100 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-violet-100 text-violet-600 flex items-center justify-center shrink-0">
              <BrainCircuit className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Configure Your Quiz
              </h2>
              <p className="text-xs text-slate-500">
                Choose a subject and deck size to generate your test.
              </p>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="quiz-subject"
                className="block text-sm font-semibold text-slate-700 mb-1.5"
              >
                Subject
              </label>
              <select
                id="quiz-subject"
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                className="w-full rounded-xl border border-violet-200 bg-[#FAF8FF] px-3.5 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-500/30"
              >
                <option value="all">
                  All Subjects ({flashcards.length} cards)
                </option>
                {subjects.map((s) => {
                  const count = flashcards.filter(
                    (c) => c.subject_id === s.id
                  ).length
                  return (
                    <option key={s.id} value={s.id} disabled={count === 0}>
                      {s.name} ({count} {count === 1 ? 'card' : 'cards'})
                    </option>
                  )
                })}
              </select>
            </div>

            <div>
              <label
                htmlFor="quiz-count"
                className="block text-sm font-semibold text-slate-700 mb-1.5"
              >
                Number of Questions
              </label>
              <select
                id="quiz-count"
                value={questionCount}
                onChange={(e) => setQuestionCount(e.target.value)}
                className="w-full rounded-xl border border-violet-200 bg-[#FAF8FF] px-3.5 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-500/30"
              >
                <option value="5">5 Questions</option>
                <option value="10">10 Questions</option>
                <option value="15">15 Questions</option>
                <option value="all">
                  All Available ({eligibleCards.length})
                </option>
              </select>
            </div>
          </div>

          {eligibleCards.length === 0 ? (
            <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 text-sm text-amber-800 font-medium">
              The selected subject has no flashcards yet. Pick another subject or add cards first.
            </div>
          ) : (
            <div className="rounded-2xl bg-[#FAF8FF] border border-violet-100 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-sm font-bold text-slate-900">
                  Ready:{' '}
                  {questionCount === 'all'
                    ? eligibleCards.length
                    : Math.min(Number(questionCount), eligibleCards.length)}{' '}
                  multiple-choice questions
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Answers update your card mastery progress automatically.
                </p>
              </div>
              <button
                type="button"
                onClick={handleStartQuiz}
                disabled={!canStartQuiz}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-violet-600 text-white text-sm font-semibold hover:bg-violet-700 shadow-md shadow-violet-200 transition cursor-pointer disabled:opacity-50"
              >
                <Play className="w-4 h-4" />
                Start Quiz
              </button>
            </div>
          )}
        </div>
      ) : stage === 'active' && currentQuestion ? (
        <div className="max-w-3xl mx-auto space-y-5">
          {/* Progress Header */}
          <div className="rounded-2xl bg-white border border-violet-100 p-4 shadow-xs space-y-2.5">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-slate-700">
                Question{' '}
                <span className="text-violet-700 font-bold">
                  {currentIndex + 1}
                </span>{' '}
                of {questions.length}
              </span>
              <span className="text-emerald-600">
                Score: {scoreCount} / {answersLog.length}
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-violet-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-violet-600 to-purple-500 transition-all duration-300"
                style={{
                  width: `${Math.round(
                    ((currentIndex + (selectedOption ? 1 : 0)) /
                      questions.length) *
                      100
                  )}%`,
                }}
              />
            </div>
          </div>

          {/* Question Card */}
          <div className="rounded-3xl bg-white border border-violet-100 p-6 sm:p-8 shadow-md space-y-6">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-50 border border-violet-100 text-xs font-bold text-violet-700">
                <span
                  className="w-2 h-2 rounded-full"
                  style={{
                    backgroundColor:
                      currentQuestion.card.subject?.color || '#7C3AED',
                  }}
                />
                {currentQuestion.card.subject?.name || 'General'}
              </span>
              <span className="text-xs font-semibold uppercase text-slate-400">
                {currentQuestion.card.difficulty}
              </span>
            </div>

            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 leading-snug">
              {currentQuestion.card.question}
            </h2>

            {/* Options */}
            <div className="space-y-3">
              {currentQuestion.options.map((option, idx) => {
                const isSelected = selectedOption === option
                const isCorrect = option === currentQuestion.correctAnswer
                const answered = selectedOption !== null

                let optionClass =
                  'bg-[#FAF8FF] border-violet-100 text-slate-800 hover:border-violet-400 hover:bg-violet-50/70'

                if (answered) {
                  if (isCorrect) {
                    optionClass =
                      'bg-emerald-50 border-emerald-400 text-emerald-900 ring-2 ring-emerald-200'
                  } else if (isSelected && !isCorrect) {
                    optionClass =
                      'bg-rose-50 border-rose-400 text-rose-900 ring-2 ring-rose-200'
                  } else {
                    optionClass =
                      'bg-slate-50 border-slate-200 text-slate-400 opacity-75'
                  }
                }

                return (
                  <button
                    key={`${idx}-${option.slice(0, 20)}`}
                    type="button"
                    disabled={answered}
                    onClick={() => handleSelectOption(option)}
                    className={`w-full text-left rounded-2xl border p-4 transition flex items-start justify-between gap-3 ${
                      answered ? 'cursor-default' : 'cursor-pointer'
                    } ${optionClass}`}
                  >
                    <div className="flex items-start gap-3">
                      <span className="w-7 h-7 rounded-lg bg-white border border-violet-200 text-xs font-bold text-violet-700 flex items-center justify-center shrink-0 mt-0.5">
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span className="text-sm sm:text-base font-medium leading-relaxed whitespace-pre-line">
                        {option}
                      </span>
                    </div>

                    {answered && isCorrect && (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    )}
                    {answered && isSelected && !isCorrect && (
                      <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                    )}
                  </button>
                )
              })}
            </div>

            {selectedOption !== null && (
              <div className="pt-3 border-t border-violet-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p
                  className={`text-sm font-semibold ${
                    selectedOption === currentQuestion.correctAnswer
                      ? 'text-emerald-700'
                      : 'text-rose-700'
                  }`}
                >
                  {selectedOption === currentQuestion.correctAnswer
                    ? 'Correct! Nice recall.'
                    : 'Not quite — review the highlighted correct answer above.'}
                </p>

                <button
                  type="button"
                  onClick={handleNextQuestion}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-violet-600 text-white text-sm font-semibold hover:bg-violet-700 transition cursor-pointer"
                >
                  {currentIndex < questions.length - 1
                    ? 'Next Question'
                    : 'View Final Results'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Results Screen */
        <div className="max-w-3xl mx-auto space-y-6">
          <div className="rounded-3xl bg-white border border-violet-100 p-7 sm:p-9 text-center shadow-lg shadow-violet-100/60 space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-violet-100 text-violet-600 flex items-center justify-center mx-auto">
              <Award className="w-8 h-8" />
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              Quiz Complete!
            </h2>
            <p className="text-sm text-slate-500">
              {scorePercent >= 80
                ? 'Outstanding mastery! You have a strong grasp of this material.'
                : scorePercent >= 50
                ? 'Good effort! A quick study review will lock in the rest.'
                : 'Keep practicing — revisit the missed cards in Study Mode.'}
            </p>

            <div className="inline-flex items-baseline gap-2 px-6 py-3 rounded-2xl bg-[#FAF8FF] border border-violet-200">
              <span className="text-4xl font-extrabold text-violet-700">
                {scorePercent}%
              </span>
              <span className="text-sm font-semibold text-slate-600">
                ({scoreCount} / {questions.length} correct)
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleStartQuiz}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-violet-600 text-white text-sm font-semibold hover:bg-violet-700 transition cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Retake Quiz
              </button>
              <button
                type="button"
                onClick={() => setStage('setup')}
                className="px-5 py-2.5 rounded-xl border border-violet-200 text-slate-700 text-sm font-semibold hover:bg-violet-50 transition cursor-pointer"
              >
                Change Settings
              </button>
              <Link
                to="/study"
                className="px-5 py-2.5 rounded-xl bg-violet-50 text-violet-700 text-sm font-semibold hover:bg-violet-100 transition"
              >
                Open Study Mode
              </Link>
            </div>
          </div>

          {/* Answer Review Breakdown */}
          <div className="rounded-3xl bg-white border border-violet-100 p-6 shadow-sm space-y-4">
            <h3 className="text-lg font-bold text-slate-900">
              Answer Breakdown
            </h3>
            <div className="space-y-3">
              {answersLog.map((item, index) => (
                <div
                  key={`${item.card.id}-${index}`}
                  className={`rounded-2xl border p-4 ${
                    item.isCorrect
                      ? 'bg-emerald-50/50 border-emerald-200'
                      : 'bg-rose-50/50 border-rose-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-bold text-slate-900">
                      {index + 1}. {item.card.question}
                    </p>
                    {item.isCorrect ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold shrink-0">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Correct
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 text-xs font-bold shrink-0">
                        <XCircle className="w-3.5 h-3.5" />
                        Incorrect
                      </span>
                    )}
                  </div>

                  <div className="mt-2.5 space-y-1 text-xs sm:text-sm">
                    <p className="text-slate-700">
                      <span className="font-semibold">Your answer:</span>{' '}
                      <span
                        className={
                          item.isCorrect
                            ? 'text-emerald-700 font-medium'
                            : 'text-rose-700 font-medium'
                        }
                      >
                        {item.selectedAnswer}
                      </span>
                    </p>
                    {!item.isCorrect && (
                      <p className="text-slate-700">
                        <span className="font-semibold">Correct answer:</span>{' '}
                        <span className="text-emerald-700 font-semibold">
                          {item.correctAnswer}
                        </span>
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
