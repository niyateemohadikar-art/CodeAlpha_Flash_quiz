import { supabase } from '../lib/supabase'

export async function getFlashcards(userId) {
  if (!supabase) throw new Error('Supabase is not configured.')

  const { data, error } = await supabase
    .from('flashcards')
    .select('*, subject:subjects(id, name, color)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data ?? []
}

export async function createFlashcard({
  userId,
  subjectId = null,
  question,
  answer,
  difficulty = 'medium',
}) {
  if (!supabase) throw new Error('Supabase is not configured.')

  const cleanQuestion = question.trim()
  const cleanAnswer = answer.trim()
  if (!cleanQuestion) throw new Error('Question is required.')
  if (!cleanAnswer) throw new Error('Answer is required.')

  const { data, error } = await supabase
    .from('flashcards')
    .insert({
      user_id: userId,
      subject_id: subjectId || null,
      question: cleanQuestion,
      answer: cleanAnswer,
      difficulty,
    })
    .select('*, subject:subjects(id, name, color)')
    .single()

  if (error) throw error
  return data
}

export async function updateFlashcard(
  id,
  userId,
  { subjectId, question, answer, difficulty }
) {
  if (!supabase) throw new Error('Supabase is not configured.')

  const payload = {}
  if (subjectId !== undefined) {
    payload.subject_id = subjectId || null
  }
  if (typeof question === 'string') {
    const cleanQuestion = question.trim()
    if (!cleanQuestion) throw new Error('Question is required.')
    payload.question = cleanQuestion
  }
  if (typeof answer === 'string') {
    const cleanAnswer = answer.trim()
    if (!cleanAnswer) throw new Error('Answer is required.')
    payload.answer = cleanAnswer
  }
  if (difficulty) {
    payload.difficulty = difficulty
  }

  const { data, error } = await supabase
    .from('flashcards')
    .update(payload)
    .eq('id', id)
    .eq('user_id', userId)
    .select('*, subject:subjects(id, name, color)')
    .single()

  if (error) throw error
  return data
}

export async function deleteFlashcard(id, userId) {
  if (!supabase) throw new Error('Supabase is not configured.')

  const { error } = await supabase
    .from('flashcards')
    .delete()
    .eq('id', id)
    .eq('user_id', userId)

  if (error) throw error
}
