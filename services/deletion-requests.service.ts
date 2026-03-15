import { createClient } from '@/lib/supabase/client'
import type { DeletionRequest, DeletionStatus } from '@/lib/types'
import { getCurrentUserOrThrow } from '@/services/auth.service'

export function generateDeletionTemplate(company: string) {
  return `Subject: Data Deletion Request - Right to Be Forgotten
Dear ${company} Privacy Team,
I am requesting deletion of all personal data your organization stores about
me under applicable privacy laws, including GDPR Article 17 and similar data
erasure rights.
Please delete all personal information associated with my identity, including
but not limited to:
- Account data
- Contact information
- Tracking and behavioral data
- Data shared with third parties
Please confirm deletion within the legally required time period.
Best regards,
[Your Name]
[Your Email]`
}

export async function listDeletionRequests() {
  const user = await getCurrentUserOrThrow()
  const supabase = createClient()

  const { data, error } = await supabase
    .from('deletion_requests')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  if (error) throw error
  return (data ?? []) as DeletionRequest[]
}

export async function createDeletionRequest(company: string, email: string) {
  const user = await getCurrentUserOrThrow()
  const supabase = createClient()

  const { data, error } = await supabase
    .from('deletion_requests')
    .insert({
      user_id: user.id,
      company,
      email,
      status: 'pending',
      template: generateDeletionTemplate(company),
    })
    .select('*')
    .single()

  if (error) throw error
  return data as DeletionRequest
}

export async function updateDeletionRequestStatus(
  id: string,
  status: DeletionStatus
) {
  const supabase = createClient()
  const patch: Record<string, unknown> = { status }

  if (status === 'sent') patch.date_sent = new Date().toISOString().slice(0, 10)
  if (status === 'completed' || status === 'acknowledged') {
    patch.response_date = new Date().toISOString().slice(0, 10)
  }

  const { error } = await supabase
    .from('deletion_requests')
    .update(patch)
    .eq('id', id)

  if (error) throw error
}