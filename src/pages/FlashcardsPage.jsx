import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Filter,
  FolderKanban,
  Layers,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import {
  createFlashcard,
  deleteFlashcard,
  getFlashcards,
  updateFlashcard,
} from '../services/flashcardsService'
import {
  createSubject,
  deleteSubject,
  getSubjects,
  updateSubject,
} from '../services/subjectsService'
import { getStudyProgress } from '../services/studyService'
import LoadingSpinner from '../components/ui/LoadingSpinner'
import ErrorBanner from '../components/ui/ErrorBanner'
import EmptyState from '../components/ui/EmptyState'
import ConfirmModal from '../components/ui/ConfirmModal'
import FlashcardFormModal from '../components/flashcards/FlashcardFormModal'
import SubjectManagerModal from '../components/flashcards/SubjectManagerModal'

export default function FlashcardsPage() {
  const { user } = useAuth()
  const [flashcards, setFlashcards] = useState([])
  const [subjects, setSubjects] = useState([])
  const [progressRows, setProgressRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Filters
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedSubject, setSelectedSubject] = useState('all')
  const [selectedStatus, setSelectedStatus] = useState('all')
  const [selectedDifficulty, setSelectedDifficulty] = useState('all')

  // Modals
  const [formOpen, setFormOpen] = useState(false)
  const [editingCard, setEditingCard] = useState(null)
  const [subjectsModalOpen, setSubjectsModalOpen] = useState(false)
  const [deletingCard, setDeletingCard] = useState(null)
  const [deletingBusy, setDeletingBusy] = useState(false)

  const loadData = useCallback(async () => {
    if (!user?.id) return
    try {
      setLoading(true)
      setError('')
      const [cardsData, subjectsData, progressData] = await Promise.all([
        getFlashcards(user.id),
        getSubjects(user.id),
        getStudyProgress(user.id),
      ])
      setFlashcards(cardsData)
      setSubjects(subjectsData)
      setProgressRows(progressData)
    } catch (err) {
      setError(err.message || 'Failed to load flashcards.')
    } finally {
      setLoading(false)
    }
  }, [user?.id])

  useEffect(() => {
    loadData()
  }, [loadData])

  const progressMap = useMemo(
    () => new Map(progressRows.map((p) => [p.flashcard_id, p])),
    [progressRows]
  )

  const flashcardCountsBySubject = useMemo(() => {
    const counts = {}
    for (const card of flashcards) {
      if (card.subject_id) {
        counts[card.subject_id] = (counts[card.subject_id] || 0) + 1
      }
    }
    return counts
  }, [flashcards])

  const filteredCards = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return flashcards.filter((card) => {
      if (selectedSubject === 'uncategorized' && card.subject_id !== null) {
        return false
      }
      if (
        selectedSubject !== 'all' &&
        selectedSubject !== 'uncategorized' &&
        card.subject_id !== selectedSubject
      ) {
        return false
      }

      if (
        selectedDifficulty !== 'all' &&
        card.difficulty !== selectedDifficulty
      ) {
        return false
      }

      const cardStatus = progressMap.get(card.id)?.status || 'unstudied'
      if (selectedStatus !== 'all' && cardStatus !== selectedStatus) {
        return false
      }

      if (q) {
        const matchesQuestion = card.question.toLowerCase().includes(q)
        const matchesAnswer = card.answer.toLowerCase().includes(q)
        const matchesSubject = card.subject?.name?.toLowerCase().includes(q)
        if (!matchesQuestion && !matchesAnswer && !matchesSubject) return false
      }

      return true
    })
  }, [
    flashcards,
    searchQuery,
    selectedSubject,
    selectedStatus,
    selectedDifficulty,
    progressMap,
  ])

  const handleSaveCard = async (values) => {
    if (editingCard) {
      const updated = await updateFlashcard(editingCard.id, user.id, values)
      setFlashcards((prev) =>
        prev.map((c) => (c.id === updated.id ? updated : c))
      )
    } else {
      const created = await createFlashcard({ userId: user.id, ...values })
      setFlashcards((prev) => [created, ...prev])
    }
  }

  const handleConfirmDelete = async () => {
    if (!deletingCard) return
    try {
      setDeletingBusy(true)
      await deleteFlashcard(deletingCard.id, user.id)
      setFlashcards((prev) => prev.filter((c) => c.id !== deletingCard.id))
      setDeletingCard(null)
    } catch (err) {
      setError(err.message || 'Could not delete flashcard.')
    } finally {
      setDeletingBusy(false)
    }
  }

  const handleCreateSubject = async (values) => {
    const created = await createSubject({ userId: user.id, ...values })
    setSubjects((prev) =>
      [...prev, created].sort((a, b) => a.name.localeCompare(b.name))
    )
    return created
  }

  const handleUpdateSubject = async (id, values) => {
    const updated = await updateSubject(id, user.id, values)
    setSubjects((prev) =>
      prev
        .map((s) => (s.id === updated.id ? updated : s))
        .sort((a, b) => a.name.localeCompare(b.name))
    )
    setFlashcards((prev) =>
      prev.map((c) => (c.subject_id === updated.id ? { ...c, subject: updated } : c))
    )
  }

  const handleDeleteSubject = async (id) => {
    await deleteSubject(id, user.id)
    setSubjects((prev) => prev.filter((s) => s.id !== id))
    setFlashcards((prev) =>
      prev.map((c) =>
        c.subject_id === id ? { ...c, subject_id: null, subject: null } : c
      )
    )
    if (selectedSubject === id) {
      setSelectedSubject('all')
    }
  }

  if (loading) {
    return <LoadingSpinner label="Loading your flashcards..." />
  }

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Flashcards Library
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Create, organize, edit, and filter your study flashcards.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setSubjectsModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-violet-200 text-sm font-semibold text-slate-700 hover:bg-violet-50 hover:text-violet-700 transition cursor-pointer"
          >
            <FolderKanban className="w-4 h-4 text-violet-600" />
            Manage Subjects ({subjects.length})
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingCard(null)
              setFormOpen(true)
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-violet-600 text-white text-sm font-semibold hover:bg-violet-700 shadow-sm shadow-violet-200 transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New Flashcard
          </button>
        </div>
      </div>

      <ErrorBanner message={error} onRetry={loadData} />

      {/* Search & Filters */}
      <div className="rounded-2xl bg-white border border-violet-100 p-4 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-5 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search questions, answers, or subjects..."
            className="w-full rounded-xl border border-violet-200 bg-[#FAF8FF] pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-500"
          />
        </div>

        <div className="lg:col-span-3 relative">
          <Filter className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <select
            value={selectedSubject}
            onChange={(e) => setSelectedSubject(e.target.value)}
            aria-label="Filter by subject"
            className="w-full rounded-xl border border-violet-200 bg-[#FAF8FF] pl-10 pr-3 py-2.5 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-500"
          >
            <option value="all">All Subjects</option>
            <option value="uncategorized">General (No Subject)</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-2">
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            aria-label="Filter by mastery status"
            className="w-full rounded-xl border border-violet-200 bg-[#FAF8FF] px-3.5 py-2.5 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-500"
          >
            <option value="all">All Statuses</option>
            <option value="known">Known</option>
            <option value="need_practice">Need Practice</option>
            <option value="unstudied">Unstudied</option>
          </select>
        </div>

        <div className="lg:col-span-2">
          <select
            value={selectedDifficulty}
            onChange={(e) => setSelectedDifficulty(e.target.value)}
            aria-label="Filter by difficulty"
            className="w-full rounded-xl border border-violet-200 bg-[#FAF8FF] px-3.5 py-2.5 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-500"
          >
            <option value="all">All Levels</option>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
        </div>
      </div>

      {/* Flashcards Grid */}
      {flashcards.length === 0 ? (
        <EmptyState
          icon={Layers}
          title="Your flashcard deck is empty"
          description="Create your first flashcard and assign it to a subject to get started with Study Mode and Quiz Mode."
          action={
            <button
              type="button"
              onClick={() => {
                setEditingCard(null)
                setFormOpen(true)
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-violet-600 text-white text-sm font-semibold hover:bg-violet-700 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Create First Flashcard
            </button>
          }
        />
      ) : filteredCards.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No matching flashcards"
          description="Try clearing your search query or adjusting the subject and status filters."
          action={
            <button
              type="button"
              onClick={() => {
                setSearchQuery('')
                setSelectedSubject('all')
                setSelectedStatus('all')
                setSelectedDifficulty('all')
              }}
              className="px-4 py-2 rounded-xl bg-violet-100 text-violet-700 text-sm font-semibold hover:bg-violet-200 transition cursor-pointer"
            >
              Reset Filters
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
          {filteredCards.map((card) => {
            const progress = progressMap.get(card.id)
            return (
              <article
                key={card.id}
                className="rounded-2xl bg-white border border-violet-100 p-5 shadow-sm hover:shadow-md hover:border-violet-200 transition flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#FAF8FF] border border-violet-100 text-slate-700">
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{
                            backgroundColor: card.subject?.color || '#7C3AED',
                          }}
                        />
                        {card.subject?.name || 'General'}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold capitalize ${
                          card.difficulty === 'easy'
                            ? 'bg-emerald-50 text-emerald-700'
                            : card.difficulty === 'hard'
                            ? 'bg-rose-50 text-rose-700'
                            : 'bg-violet-50 text-violet-700'
                        }`}
                      >
                        {card.difficulty}
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCard(card)
                          setFormOpen(true)
                        }}
                        aria-label="Edit flashcard"
                        className="p-2 rounded-xl text-slate-400 hover:text-violet-600 hover:bg-violet-50 transition cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingCard(card)}
                        aria-label="Delete flashcard"
                        className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 leading-snug mb-2">
                    {card.question}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line bg-[#FAF8FF] rounded-xl p-3 border border-violet-100/80">
                    {card.answer}
                  </p>
                </div>

                <div className="flex items-center justify-between text-xs pt-2 border-t border-violet-50">
                  <span className="text-slate-400">
                    {progress
                      ? `Studied ${progress.times_studied} ${
                          progress.times_studied === 1 ? 'time' : 'times'
                        }`
                      : 'Not studied yet'}
                  </span>
                  {progress && (
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-semibold ${
                        progress.status === 'known'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}
                    >
                      {progress.status === 'known' ? 'Known' : 'Need Practice'}
                    </span>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}

      {/* Modals */}
      <FlashcardFormModal
        isOpen={formOpen}
        onClose={() => {
          setFormOpen(false)
          setEditingCard(null)
        }}
        onSave={handleSaveCard}
        onCreateSubject={handleCreateSubject}
        subjects={subjects}
        initialCard={editingCard}
      />

      <SubjectManagerModal
        isOpen={subjectsModalOpen}
        onClose={() => setSubjectsModalOpen(false)}
        subjects={subjects}
        flashcardCounts={flashcardCountsBySubject}
        onCreateSubject={handleCreateSubject}
        onUpdateSubject={handleUpdateSubject}
        onDeleteSubject={handleDeleteSubject}
      />

      <ConfirmModal
        isOpen={Boolean(deletingCard)}
        onClose={() => setDeletingCard(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Flashcard"
        message="Are you sure you want to delete this flashcard and its study progress? This action cannot be undone."
        confirmLabel="Delete Card"
        loading={deletingBusy}
      />
    </div>
  )
}
