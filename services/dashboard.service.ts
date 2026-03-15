import { listAccounts } from '@/services/accounts.service'
import { listBreaches } from '@/services/breaches.service'
import { listChallenges } from '@/services/challenges.service'
import { listDeletionRequests } from '@/services/deletion-requests.service'
import { listPermissionRecords } from '@/services/permissions.service'
import { listSocialPosts } from '@/services/social.service'
import { calculatePrivacyScore } from '@/lib/privacy-score'

export async function getDashboardSnapshot() {
  const [accounts, permissions, socialPosts, breaches, challenges, deletionRequests] =
    await Promise.all([
      listAccounts(),
      listPermissionRecords(),
      listSocialPosts(),
      listBreaches(),
      listChallenges(),
      listDeletionRequests(),
    ])

  const snapshot = {
    accounts,
    permissions,
    socialPosts,
    breaches,
    challenges,
    deletionRequests,
  }

  return {
    ...snapshot,
    privacy: calculatePrivacyScore(snapshot),
  }
}
