import { useEffect, useState } from 'react'
import { Loader2, Plus, Sparkles } from 'lucide-react'
import Modal from '../ui/Modal'
import { SUBJECT_COLORS } from '../../services/subjectsService'

export default function FlashcardFormModal({
  isOpen,
  onClose,
  onSave,
  onCreateSubject,
  subjects = [],
  initialCard = null,
}) {
  const isEditing = Boolean(initialCard)

  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [subjectId, setSubjectId] = useState('')
  const [difficulty, setDifficulty] = useState('medium')
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')

  // Inline quick subject creation
  const [showNewSubject, setShowNewSubject] = useState(false)
  const [newSubjectName, setNewSubjectName] = useState('')
  const [newSubjectColor, setNewSubjectColor] = useState(SUBJECT_COLORS[0])
  const [creatingSubject, setCreatingSubject] = useState(false)

  useEffect(() => {
    if (!isOpen) return
    setQuestion(initialCard?.question ?? '')
    setAnswer(initialCard?.answer ?? '')
    setSubjectId(initialCard?.subject_id ?? '')
    setDifficulty(initialCard?.difficulty ?? 'medium')
    setErrors({})
    setSubmitError('')
    setShowNewSubject(false)
    setNewSubjectName('')
  }, [isOpen, initialCard])

  const validate = () => {
    const next = {}
    const q = question.trim()
    const a = answer.trim()
    if (!q) next.question = 'Please enter a question or prompt.'
    else if (q.length > 2000) next.question = 'Question must be 2000 characters or fewer.'

    if (!a) next.answer = 'Please enter the answer.'
    else if (a.length > 4000) next.answer = 'Answer must be 4000 characters or fewer.'

    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleQuickSubjectCreate = async () => {
    const trimmed = newSubjectName.trim()
    if (!trimmed) {
      setErrors((prev) => ({ ...prev, newSubject: 'Enter a subject name.' }))
      return
    }
    try {
      setCreatingSubject(true)
      setErrors((prev) => ({ ...prev, newSubject: undefined }))
      const created = await onCreateSubject({
        name: trimmed,
        color: newSubjectColor,
      })
      if (created?.id) {
        setSubjectId(created.id)
      }
      setNewSubjectName('')
      setShowNewSubject(false)
    } catch (err) {
      setErrors((prev) => ({
        ...prev,
        newSubject: err.message || 'Could not create subject.',
      }))
    } finally {
      setCreatingSubject(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validate()) return

    try {
      setSubmitting(true)
      setSubmitError('')
      await onSave({
        question: question.trim(),
        answer: answer.trim(),
        subjectId: subjectId || null,
        difficulty,
      })
      onClose()
    } catch (err) {
      setSubmitError(err.message || 'Unable to save flashcard.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit Flashcard' : 'Create New Flashcard'}
      subtitle={
        isEditing
          ? 'Refine your question, answer, or subject assignment.'
          : 'Add a question and answer to strengthen your study deck.'
      }
      maxWidth="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        {submitError && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-sm text-rose-700 font-medium">
            {submitError}
          </div>
        )}

        {/* Subject Selection */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label
              htmlFor="flashcard-subject"
              className="block text-sm font-semibold text-slate-700"
            >
              Subject / Category
            </label>
            {onCreateSubject && (
              <button
                type="button"
                onClick={() => setShowNewSubject((prev) => !prev)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-violet-600 hover:text-violet-700 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                {showNewSubject ? 'Cancel new subject' : 'New subject'}
              </button>
            )}
          </div>

          <select
            id="flashcard-subject"
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className="w-full rounded-xl border border-violet-200 bg-[#FAF8FF] px-3.5 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-500 transition"
          >
            <option value="">General (No Subject)</option>
            {subjects.map((subj) => (
              <option key={subj.id} value={subj.id}>
                {subj.name}
              </option>
            ))}
          </select>

          {showNewSubject && (
            <div className="mt-3 p-3.5 rounded-2xl bg-violet-50/70 border border-violet-200 space-y-3">
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={newSubjectName}
                  onChange={(e) => setNewSubjectName(e.target.value)}
                  placeholder="e.g., Biology, Data Structures..."
                  className="flex-1 rounded-xl border border-violet-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-500"
                />
                <button
                  type="button"
                  onClick={handleQuickSubjectCreate}
                  disabled={creatingSubject}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-violet-600 text-white text-xs font-semibold hover:bg-violet-700 transition cursor-pointer disabled:opacity-60"
                >
                  {creatingSubject && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Add Subject
                </button>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-medium text-slate-500 mr-1">Color:</span>
                {SUBJECT_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setNewSubjectColor(color)}
                    aria-label={`Select color ${color}`}
                    className={`w-5 h-5 rounded-full transition cursor-pointer ${
                      newSubjectColor === color
                        ? 'ring-2 ring-offset-2 ring-violet-600 scale-110'
                        : 'opacity-80 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>

              {errors.newSubject && (
                <p className="text-xs font-medium text-rose-600">{errors.newSubject}</p>
              )}
            </div>
          )}
        </div>

        {/* Question */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label
              htmlFor="flashcard-question"
              className="block text-sm font-semibold text-slate-700"
            >
              Question <span className="text-rose-500">*</span>
            </label>
            <span className="text-xs text-slate-400">{question.length}/2000</span>
          </div>
          <textarea
            id="flashcard-question"
            rows={3}
            value={question}
            onChange={(e) => {
              setQuestion(e.target.value)
              if (errors.question) setErrors((prev) => ({ ...prev, question: undefined }))
            }}
            placeholder="What is the time complexity of binary search on a sorted array?"
            className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 transition resize-y ${
              errors.question
                ? 'border-rose-300 focus:ring-rose-500/25 focus:border-rose-500'
                : 'border-violet-200 focus:ring-violet-500/30 focus:border-violet-500'
            }`}
          />
          {errors.question && (
            <p className="mt-1 text-xs font-medium text-rose-600">{errors.question}</p>
          )}
        </div>

        {/* Answer */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label
              htmlFor="flashcard-answer"
              className="block text-sm font-semibold text-slate-700"
            >
              Answer <span className="text-rose-500">*</span>
            </label>
            <span className="text-xs text-slate-400">{answer.length}/4000</span>
          </div>
          <textarea
            id="flashcard-answer"
            rows={4}
            value={answer}
            onChange={(e) => {
              setAnswer(e.target.value)
              if (errors.answer) setErrors((prev) => ({ ...prev, answer: undefined }))
            }}
            placeholder="O(log n), because the search interval is halved at each comparison."
            className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 transition resize-y ${
              errors.answer
                ? 'border-rose-300 focus:ring-rose-500/25 focus:border-rose-500'
                : 'border-violet-200 focus:ring-violet-500/30 focus:border-violet-500'
            }`}
          />
          {errors.answer && (
            <p className="mt-1 text-xs font-medium text-rose-600">{errors.answer}</p>
          )}
        </div>

        {/* Difficulty */}
        <div>
          <span className="block text-sm font-semibold text-slate-700 mb-2">
            Difficulty Level
          </span>
          <div className="grid grid-cols-3 gap-2.5">
            {[
              { id: 'easy', label: 'Easy' },
              { id: 'medium', label: 'Medium' },
              { id: 'hard', label: 'Hard' },
            ].map((level) => (
              <button
                key={level.id}
                type="button"
                onClick={() => setDifficulty(level.id)}
                className={`py-2 px-3 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                  difficulty === level.id
                    ? 'bg-violet-600 text-white border-violet-600 shadow-xs'
                    : 'bg-[#FAF8FF] text-slate-600 border-violet-100 hover:border-violet-300'
                }`}
              >
                {level.label}
              </button>
            ))}
          </div>
        </div>

        <div className="pt-2 flex items-center justify-end gap-3 border-t border-violet-100">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-violet-600 text-sm font-semibold text-white hover:bg-violet-700 shadow-sm shadow-violet-200 transition cursor-pointer disabled:opacity-60"
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            {isEditing ? 'Save Changes' : 'Create Flashcard'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
