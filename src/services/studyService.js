import { supabase } from '../lib/supabase'

export async function getStudyProgress(userId) {
  if (!supabase) throw new Error('Supabase is not configured.')

  const { data, error } = await supabase
    .from('study_progress')
    .select('*')
    .eq('user_id', userId)
    .order('last_studied_at', { ascending: false })

  if (error) throw error
  return data ?? []
}

export async function recordCardStudy({
  userId,
  flashcardId,
  status,
  mode = 'study',
  isCorrect = null,
}) {
  if (!supabase) throw new Error('Supabase is not configured.')

  const { data: existing, error: fetchError } = await supabase
    .from('study_progress')
    .select('*')
    .eq('user_id', userId)
    .eq('flashcard_id', flashcardId)
    .maybeSingle()

  if (fetchError) throw fetchError

  const nowIso = new Date().toISOString()
  const positive = isCorrect !== null ? isCorrect : status === 'known'

  if (existing) {
    const { data, error } = await supabase
      .from('study_progress')
      .update({
        status,
        times_studied: (existing.times_studied ?? 0) + 1,
        correct_count: (existing.correct_count ?? 0) + (positive ? 1 : 0),
        incorrect_count: (existing.incorrect_count ?? 0) + (positive ? 0 : 1),
        last_mode: mode,
        last_studied_at: nowIso,
      })
      .eq('id', existing.id)
      .eq('user_id', userId)
      .select('*')
      .single()

    if (error) throw error
    return data
  }

  const { data, error } = await supabase
    .from('study_progress')
    .insert({
      user_id: userId,
      flashcard_id: flashcardId,
      status,
      times_studied: 1,
      correct_count: positive ? 1 : 0,
      incorrect_count: positive ? 0 : 1,
      last_mode: mode,
      last_studied_at: nowIso,
    })
    .select('*')
    .single()

  if (error) throw error
  return data
}

export async function getStudySessions(userId, limit = 25) {
  if (!supabase) throw new Error('Supabase is not configured.')

  const { data, error } = await supabase
    .from('study_sessions')
    .select('*, subject:subjects(id, name, color)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit)

  if (error) throw error
  return data ?? []
}

export async function createStudySession({
  userId,
  subjectId = null,
  mode,
  totalCards,
  correctCount,
  scorePercentage,
  durationSeconds = 0,
}) {
  if (!supabase) throw new Error('Supabase is not configured.')

  const { data, error } = await supabase
    .from('study_sessions')
    .insert({
      user_id: userId,
      subject_id: subjectId || null,
      mode,
      total_cards: totalCards,
      correct_count: correctCount,
      score_percentage: Math.min(100, Math.max(0, Math.round(scorePercentage))),
      duration_seconds: Math.max(0, Math.round(durationSeconds)),
    })
    .select('*, subject:subjects(id, name, color)')
    .single()

  if (error) throw error
  return data
}
