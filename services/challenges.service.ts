import { createClient } from '@/lib/supabase/client'
import type { Challenge } from '@/lib/types'
import { getCurrentUserOrThrow } from '@/services/auth.service'

export async function listChallenges() {
  const user = await getCurrentUserOrThrow()
  const supabase = createClient()

  const { data, error } = await supabase
    .from('cleanup_challenges')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: true })

  if (error) throw error
  return (data ?? []) as Challenge[]
}

export async function completeChallenge(id: string) {
  const supabase = createClient()

  const { error } = await supabase
    .from('cleanup_challenges')
    .update({ completed: true, completed_at: new Date().toISOString() })
    .eq('id', id)

  if (error) throw error
}