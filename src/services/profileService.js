import { supabase } from '../lib/supabase'

export async function getOrCreateProfile(user) {
  if (!supabase || !user?.id) return null

  const { data: existing, error: fetchError } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle()

  if (fetchError) throw fetchError
  if (existing) return existing

  const fallbackName =
    user.user_metadata?.full_name?.trim() ||
    user.email?.split('@')[0] ||
    'Student'

  const { data: created, error: insertError } = await supabase
    .from('profiles')
    .upsert(
      {
        id: user.id,
        email: user.email ?? null,
        full_name: fallbackName,
      },
      { onConflict: 'id' }
    )
    .select('*')
    .single()

  if (insertError) throw insertError
  return created
}

export async function updateUserProfile(userId, updates) {
  if (!supabase) throw new Error('Supabase is not configured.')

  const payload = {}
  if (typeof updates.full_name === 'string') {
    const trimmed = updates.full_name.trim()
    if (!trimmed) throw new Error('Full name cannot be empty.')
    payload.full_name = trimmed
  }
  if (typeof updates.avatar_color === 'string') {
    payload.avatar_color = updates.avatar_color
  }
  if (updates.daily_goal !== undefined) {
    const goal = Number(updates.daily_goal)
    if (!Number.isInteger(goal) || goal < 1 || goal > 500) {
      throw new Error('Daily goal must be a whole number between 1 and 500.')
    }
    payload.daily_goal = goal
  }

  const { data, error } = await supabase
    .from('profiles')
    .update(payload)
    .eq('id', userId)
    .select('*')
    .single()

  if (error) throw error
  return data
}
