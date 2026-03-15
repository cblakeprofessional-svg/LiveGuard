import { createClient } from '@/lib/supabase/client'
import { getCurrentUserOrThrow } from '@/services/auth.service'

const DEFAULT_CHALLENGES = [
  {
    title: 'Review old accounts',
    description: 'Mark at least 3 dormant accounts as inactive.',
    category: 'accounts',
    points: 40,
  },
  {
    title: 'Audit permissions',
    description: 'Review browser permissions and reduce one risky permission.',
    category: 'permissions',
    points: 30,
  },
  {
    title: 'Clean risky posts',
    description: 'Archive or delete 2 risky social posts.',
    category: 'social',
    points: 50,
  },
  {
    title: 'Strengthen security',
    description: 'Run a password breach check and update 1 weak password.',
    category: 'security',
    points: 60,
  },
] as const

export async function ensureUserBootstrap() {
  const user = await getCurrentUserOrThrow()
  const supabase = createClient()

  const { error: profileError } = await supabase.from('profiles').upsert(
    {
      id: user.id,
      email: user.email ?? null,
    },
    { onConflict: 'id' }
  )

  if (profileError) {
    throw profileError
  }

  const { data: existingChallenges, error: challengeCheckError } = await supabase
    .from('cleanup_challenges')
    .select('id')
    .eq('user_id', user.id)
    .limit(1)

  if (challengeCheckError) {
    throw challengeCheckError
  }

  if ((existingChallenges ?? []).length === 0) {
    const { error: insertError } = await supabase.from('cleanup_challenges').insert(
      DEFAULT_CHALLENGES.map((challenge) => ({
        user_id: user.id,
        title: challenge.title,
        description: challenge.description,
        category: challenge.category,
        points: challenge.points,
        completed: false,
      }))
    )

    if (insertError) {
      throw insertError
    }
  }
}