import { createClient } from '@/lib/supabase/client'
import type { Breach, BreachStatus, MonitoredEmail } from '@/lib/types'
import { getCurrentUserOrThrow } from '@/services/auth.service'

export async function listBreaches() {
  const user = await getCurrentUserOrThrow()
  const supabase = createClient()

  const { data, error } = await supabase
    .from('breaches')
    .select('*')
    .eq('user_id', user.id)
    .order('date', { ascending: false })

  if (error) throw error
  return (data ?? []) as Breach[]
}

export async function updateBreachStatus(id: string, status: BreachStatus) {
  const supabase = createClient()

  const { error } = await supabase
    .from('breaches')
    .update({ status })
    .eq('id', id)

  if (error) throw error
}

export async function listMonitoredEmails() {
  const user = await getCurrentUserOrThrow()
  const supabase = createClient()

  const { data, error } = await supabase
    .from('monitored_emails')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  if (error) throw error
  return (data ?? []) as MonitoredEmail[]
}

export async function addMonitoredEmail(email: string) {
  const user = await getCurrentUserOrThrow()
  const supabase = createClient()

  const { data, error } = await supabase
    .from('monitored_emails')
    .upsert({ user_id: user.id, email }, { onConflict: 'user_id,email' })
    .select('*')
    .single()

  if (error) throw error
  return data as MonitoredEmail
}

export async function removeMonitoredEmail(email: string) {
  const user = await getCurrentUserOrThrow()
  const supabase = createClient()

  const { error } = await supabase
    .from('monitored_emails')
    .delete()
    .eq('user_id', user.id)
    .eq('email', email)

  if (error) throw error
}

export async function syncBreachesWithHibp(emails: string[]) {
  const response = await fetch('/api/breaches/hibp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ emails }),
  })

  if (!response.ok) {
    const errorBody = await response.json().catch(() => null)
    throw new Error(errorBody?.error ?? 'HIBP sync failed.')
  }

  const payload = (await response.json()) as {
    items: Array<Omit<Breach, 'id' | 'user_id' | 'created_at' | 'updated_at'>>
  }

  const user = await getCurrentUserOrThrow()
  const supabase = createClient()

  if (payload.items.length === 0) return [] as Breach[]

  const { data, error } = await supabase
    .from('breaches')
    .insert(
      payload.items.map((item) => ({
        ...item,
        user_id: user.id,
      }))
    )
    .select('*')

  if (error) throw error

  await supabase
    .from('monitored_emails')
    .update({ last_checked_at: new Date().toISOString() })
    .in('email', emails)

  return (data ?? []) as Breach[]
}

export async function checkPasswordPwned(password: string) {
  const response = await fetch('/api/pwned-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password }),
  })

  if (!response.ok) {
    throw new Error('Password breach check failed.')
  }

  return (await response.json()) as { pwned: boolean; count: number }
}