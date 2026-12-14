import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { getOrCreateProfile, updateUserProfile } from '../services/profileService'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [profileLoading, setProfileLoading] = useState(false)

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false)
      return
    }

    let mounted = true

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!mounted) return
        if (error) {
          console.error('Failed to get auth session:', error.message)
        }
        setSession(data?.session ?? null)
        setUser(data?.session?.user ?? null)
        setLoading(false)
      })
      .catch(() => {
        if (mounted) setLoading(false)
      })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return
      setSession(nextSession ?? null)
      setUser(nextSession?.user ?? null)
      if (!nextSession?.user) {
        setProfile(null)
      }
      setLoading(false)
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  const loadProfile = useCallback(async (currentUser) => {
    if (!currentUser) {
      setProfile(null)
      return null
    }
    setProfileLoading(true)
    try {
      const data = await getOrCreateProfile(currentUser)
      setProfile(data)
      return data
    } catch (err) {
      console.error('Error loading profile:', err.message)
      return null
    } finally {
      setProfileLoading(false)
    }
  }, [])

  useEffect(() => {
    if (user?.id) {
      loadProfile(user)
    } else {
      setProfile(null)
    }
  }, [user, loadProfile])

  const signUp = async ({ email, password, fullName }) => {
    if (!supabase) throw new Error('Supabase is not configured.')

    const cleanName = fullName.trim()
    const cleanEmail = email.trim().toLowerCase()

    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        data: {
          full_name: cleanName,
        },
        emailRedirectTo: `${window.location.origin}/login`,
      },
    })

    if (error) throw error

    return {
      user: data.user,
      session: data.session,
      needsEmailConfirmation: Boolean(data.user && !data.session),
    }
  }

  const signIn = async ({ email, password }) => {
    if (!supabase) throw new Error('Supabase is not configured.')

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    })

    if (error) throw error
    return data
  }

  const signOut = async () => {
    if (!supabase) return
    const { error } = await supabase.auth.signOut()
    if (error) throw error
    setSession(null)
    setUser(null)
    setProfile(null)
  }

  const updateProfile = async (updates) => {
    if (!user?.id) throw new Error('You must be signed in.')
    const updated = await updateUserProfile(user.id, updates)
    setProfile(updated)
    return updated
  }

  const value = {
    session,
    user,
    profile,
    loading,
    profileLoading,
    isAuthenticated: Boolean(user),
    signUp,
    signIn,
    signOut,
    updateProfile,
    refreshProfile: () => loadProfile(user),
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return ctx
}
