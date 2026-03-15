import type { DashboardSnapshot } from '@/lib/types'

export function calculatePrivacyScore(snapshot: DashboardSnapshot) {
  const totalAccounts = snapshot.accounts.length
  const breachedAccounts = snapshot.accounts.filter((a) => a.status === 'breached').length
  const riskyPermissions = snapshot.permissions.filter((p) => p.risk_level === 'high').length
  const riskySocialPosts = snapshot.socialPosts.filter((p) => p.sentiment === 'risky').length
  const unresolvedBreaches = snapshot.breaches.filter((b) => b.status !== 'resolved').length
  const completedChallenges = snapshot.challenges.filter((c) => c.completed).length
  const completedDeletionRequests = snapshot.deletionRequests.filter((r) => r.status === 'completed').length

  let score = 100

  score -= breachedAccounts * 12
  score -= riskyPermissions * 10
  score -= riskySocialPosts * 8
  score -= unresolvedBreaches * 12
  score += completedChallenges * 4
  score += completedDeletionRequests * 3

  if (totalAccounts >= 30) score -= 5
  if (totalAccounts >= 60) score -= 5

  score = Math.max(0, Math.min(100, score))

  return {
    score,
    breakdown: {
      breachedAccounts,
      riskyPermissions,
      riskySocialPosts,
      unresolvedBreaches,
      completedChallenges,
      completedDeletionRequests,
    },
  }
}