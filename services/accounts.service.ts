import { createClient } from '@/lib/supabase/client'
import type { Account } from '@/lib/types'
import { getCurrentUserOrThrow } from '@/services/auth.service'

export async function listAccounts() {
  const user = await getCurrentUserOrThrow()
  const supabase = createClient()

  const { data, error } = await supabase
    .from('accounts')
    .select('*')
    .eq('user_id', user.id)
    .order('signup_date', { ascending: false })

  if (error) throw error

  return (data ?? []) as Account[]
}

export async function upsertAccounts(
  accounts: Array<Omit<Account, 'id' | 'user_id' | 'created_at' | 'updated_at'>>
) {
  const user = await getCurrentUserOrThrow()
  const supabase = createClient()

  const payload = accounts.map((account) => ({
    ...account,
    user_id: user.id,
  }))

  const { data, error } = await supabase
    .from('accounts')
    .upsert(payload, { onConflict: 'user_id,platform,email' })
    .select('*')

  if (error) throw error

  return (data ?? []) as Account[]
}