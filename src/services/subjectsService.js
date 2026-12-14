import { supabase } from '../lib/supabase'

export const SUBJECT_COLORS = [
  '#7C3AED', // Violet
  '#6366F1', // Indigo
  '#EC4899', // Pink
  '#0EA5E9', // Sky
  '#10B981', // Emerald
  '#F59E0B', // Amber
  '#8B5CF6', // Purple
  '#14B8A6', // Teal
]

export async function getSubjects(userId) {
  if (!supabase) throw new Error('Supabase is not configured.')

  const { data, error } = await supabase
    .from('subjects')
    .select('*')
    .eq('user_id', userId)
    .order('name', { ascending: true })

  if (error) throw error
  return data ?? []
}

export async function createSubject({ userId, name, description = '', color = '#7C3AED' }) {
  if (!supabase) throw new Error('Supabase is not configured.')

  const cleanName = name.trim()
  if (!cleanName) throw new Error('Subject name is required.')
  if (cleanName.length > 80) throw new Error('Subject name must be 80 characters or fewer.')

  const { data, error } = await supabase
    .from('subjects')
    .insert({
      user_id: userId,
      name: cleanName,
      description: description.trim(),
      color,
    })
    .select('*')
    .single()

  if (error) {
    if (error.code === '23505') {
      throw new Error(`Subject "${cleanName}" already exists.`)
    }
    throw error
  }
  return data
}

export async function updateSubject(id, userId, { name, description, color }) {
  if (!supabase) throw new Error('Supabase is not configured.')

  const payload = {}
  if (typeof name === 'string') {
    const cleanName = name.trim()
    if (!cleanName) throw new Error('Subject name is required.')
    if (cleanName.length > 80) throw new Error('Subject name must be 80 characters or fewer.')
    payload.name = cleanName
  }
  if (typeof description === 'string') {
    payload.description = description.trim()
  }
  if (typeof color === 'string') {
    payload.color = color
  }

  const { data, error } = await supabase
    .from('subjects')
    .update(payload)
    .eq('id', id)
    .eq('user_id', userId)
    .select('*')
    .single()

  if (error) {
    if (error.code === '23505') {
      throw new Error(`Subject "${payload.name}" already exists.`)
    }
    throw error
  }
  return data
}

export async function deleteSubject(id, userId) {
  if (!supabase) throw new Error('Supabase is not configured.')

  const { error } = await supabase
    .from('subjects')
    .delete()
    .eq('id', id)
    .eq('user_id', userId)

  if (error) throw error
}
