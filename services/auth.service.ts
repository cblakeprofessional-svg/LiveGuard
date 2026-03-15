import { createClient } from '@/lib/supabase/client'

export async function getCurrentUserOrThrow() {
  const supabase = createClient()

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()

  if (error || !user) {
    throw new Error('Please sign in first.')
  }

  return user
}

export async function getCurrentSession() {
  const supabase = createClient()

  const {
    data: { session },
  } = await supabase.auth.getSession()

  return session
}

export async function signOutCurrentUser() {
  const supabase = createClient()

  const { error } = await supabase.auth.signOut()

  if (error) {
    throw error
  }
}