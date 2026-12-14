import { useState } from 'react'
import { FolderPlus, Loader2, Pencil, Trash2, Check, X } from 'lucide-react'
import Modal from '../ui/Modal'
import { SUBJECT_COLORS } from '../../services/subjectsService'

export default function SubjectManagerModal({
  isOpen,
  onClose,
  subjects = [],
  flashcardCounts = {},
  onCreateSubject,
  onUpdateSubject,
  onDeleteSubject,
}) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [color, setColor] = useState(SUBJECT_COLORS[0])
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState('')

  const [editingId, setEditingId] = useState(null)
  const [editName, setEditName] = useState('')
  const [editColor, setEditColor] = useState(SUBJECT_COLORS[0])
  const [busyId, setBusyId] = useState(null)

  const handleCreate = async (e) => {
    e.preventDefault()
    const clean = name.trim()
    if (!clean) {
      setError('Subject name is required.')
      return
    }
    try {
      setCreating(true)
      setError('')
      await onCreateSubject({ name: clean, description: description.trim(), color })
      setName('')
      setDescription('')
      setColor(SUBJECT_COLORS[0])
    } catch (err) {
      setError(err.message || 'Failed to create subject.')
    } finally {
      setCreating(false)
    }
  }

  const startEdit = (subj) => {
    setEditingId(subj.id)
    setEditName(subj.name)
    setEditColor(subj.color || SUBJECT_COLORS[0])
    setError('')
  }

  const handleSaveEdit = async (id) => {
    const clean = editName.trim()
    if (!clean) {
      setError('Subject name cannot be empty.')
      return
    }
    try {
      setBusyId(id)
      setError('')
      await onUpdateSubject(id, { name: clean, color: editColor })
      setEditingId(null)
    } catch (err) {
      setError(err.message || 'Failed to update subject.')
    } finally {
      setBusyId(null)
    }
  }

  const handleDelete = async (id) => {
    try {
      setBusyId(id)
      setError('')
      await onDeleteSubject(id)
    } catch (err) {
      setError(err.message || 'Failed to delete subject.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Manage Subjects"
      subtitle="Organize your flashcards into focused study topics."
      maxWidth="max-w-xl"
    >
      <div className="space-y-6">
        {error && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-sm text-rose-700 font-medium">
            {error}
          </div>
        )}

        {/* Create Subject Form */}
        <form
          onSubmit={handleCreate}
          className="rounded-2xl bg-[#FAF8FF] border border-violet-100 p-4 space-y-3"
        >
          <p className="text-xs font-bold uppercase tracking-wider text-violet-700 flex items-center gap-1.5">
            <FolderPlus className="w-4 h-4" />
            Add New Subject
          </p>

          <div className="grid sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Subject name (e.g. Organic Chemistry)"
              maxLength={80}
              className="rounded-xl border border-violet-200 bg-white px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-500"
            />
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short description (optional)"
              maxLength={140}
              className="rounded-xl border border-violet-200 bg-white px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-500"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-slate-500">Badge Color:</span>
              {SUBJECT_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  aria-label={`Color ${c}`}
                  className={`w-5 h-5 rounded-full transition cursor-pointer ${
                    color === c
                      ? 'ring-2 ring-offset-2 ring-violet-600 scale-110'
                      : 'opacity-80 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>

            <button
              type="submit"
              disabled={creating}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-violet-600 text-white text-xs font-semibold hover:bg-violet-700 transition cursor-pointer disabled:opacity-60"
            >
              {creating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Create Subject
            </button>
          </div>
        </form>

        {/* Subject List */}
        <div>
          <h3 className="text-sm font-bold text-slate-800 mb-3">
            Your Subjects ({subjects.length})
          </h3>

          {subjects.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-6 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
              No subjects yet. Create one above to categorize your flashcards.
            </p>
          ) : (
            <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
              {subjects.map((subj) => {
                const count = flashcardCounts[subj.id] || 0
                const isEditing = editingId === subj.id
                const isBusy = busyId === subj.id

                return (
                  <div
                    key={subj.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-2xl border border-violet-100 bg-white hover:border-violet-200 transition"
                  >
                    {isEditing ? (
                      <div className="flex-1 flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="flex-1 min-w-[140px] rounded-lg border border-violet-200 px-2.5 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/30"
                        />
                        <div className="flex items-center gap-1.5">
                          {SUBJECT_COLORS.slice(0, 5).map((c) => (
                            <button
                              key={c}
                              type="button"
                              onClick={() => setEditColor(c)}
                              className={`w-4 h-4 rounded-full cursor-pointer ${
                                editColor === c ? 'ring-2 ring-offset-1 ring-violet-600' : ''
                              }`}
                              style={{ backgroundColor: c }}
                            />
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleSaveEdit(subj.id)}
                          disabled={isBusy}
                          className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600 hover:bg-emerald-100 cursor-pointer"
                          title="Save"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="p-1.5 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 cursor-pointer"
                          title="Cancel"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className="w-3.5 h-3.5 rounded-full shrink-0"
                            style={{ backgroundColor: subj.color || '#7C3AED' }}
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-900 truncate">
                              {subj.name}
                            </p>
                            <p className="text-xs text-slate-500 truncate">
                              {count} {count === 1 ? 'card' : 'cards'}
                              {subj.description ? ` • ${subj.description}` : ''}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => startEdit(subj)}
                            disabled={isBusy}
                            aria-label={`Edit ${subj.name}`}
                            className="p-2 rounded-xl text-slate-400 hover:text-violet-600 hover:bg-violet-50 transition cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(subj.id)}
                            disabled={isBusy}
                            aria-label={`Delete ${subj.name}`}
                            className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                          >
                            {isBusy ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <Trash2 className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </Modal>
  )
}
