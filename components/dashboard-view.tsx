'use client'

import { useEffect, useState } from 'react'
import { SummaryCards } from '@/components/summary-cards'
import { PrivacyScoreRing } from '@/components/privacy-score-ring'
import { ShadowScanPanel } from '@/components/shadow-scan-panel'
import { PermissionsPanel } from '@/components/permissions-panel'
import { SocialCleanupPanel } from '@/components/social-cleanup-panel'
import { BreachRadarPanel } from '@/components/breach-radar-panel'
import { DataMap } from '@/components/data-map'
import { ChallengesPanel } from '@/components/challenges-panel'
import { DeletionBotPanel } from '@/components/deletion-bot-panel'
import { PrivacyBanner } from '@/components/privacy-banner'
import { getDashboardSnapshot } from '@/services/dashboard.service'
import { getCurrentSession } from '@/services/auth.service'
import { subscribeToDataChanges } from '@/lib/data-events'

export function DashboardView() {
  const [loading, setLoading] = useState(true)
  const [userEmail, setUserEmail] = useState('')

  const [summary, setSummary] = useState({
    totalAccounts: 0,
    activeBreaches: 0,
    riskyPermissions: 0,
    privacyScore: 100,
  })

  useEffect(() => {
    let active = true

    async function load() {
      try {
        const [snapshot, session] = await Promise.all([
          getDashboardSnapshot(),
          getCurrentSession(),
        ])

        if (!active) return

        setSummary({
          totalAccounts: snapshot.accounts.length,
          activeBreaches: snapshot.breaches.filter((b) => b.status === 'new').length,
          riskyPermissions: snapshot.permissions.filter((p) => p.risk_level === 'high').length,
          privacyScore: snapshot.privacy.score,
        })

        setUserEmail(session?.user?.email ?? '')
      } catch {
        if (!active) return

        setSummary({
          totalAccounts: 0,
          activeBreaches: 0,
          riskyPermissions: 0,
          privacyScore: 100,
        })

        setUserEmail('')
      } finally {
        if (active) setLoading(false)
      }
    }

    void load()

    const unsubscribe = subscribeToDataChanges(() => {
      void load()
    })

    return () => {
      active = false
      unsubscribe()
    }
  }, [])

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground mt-1">Your digital footprint at a glance</p>
        </div>

        <div className="rounded-xl border border-primary/20 bg-primary/5 px-4 py-3">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Signed in account</p>
          <p className="text-sm font-medium break-all">
            {userEmail || 'No authenticated account'}
          </p>
        </div>
      </div>

      <PrivacyBanner />

      <SummaryCards
        totalAccounts={summary.totalAccounts}
        activeBreaches={summary.activeBreaches}
        riskyPermissions={summary.riskyPermissions}
        privacyScore={summary.privacyScore}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 flex justify-center">
          <div className="glass-card rounded-xl p-6 w-full flex flex-col items-center">
            <PrivacyScoreRing score={summary.privacyScore} size={220} />

            <div className="mt-4 text-center">
              <p className="text-sm text-muted-foreground">AI-calculated based on your</p>
              <p className="text-sm text-muted-foreground">accounts, permissions, and online presence</p>
              {loading && <p className="text-xs text-muted-foreground mt-2">Refreshing…</p>}
            </div>
          </div>
        </div>

        <div className="lg:col-span-2">
          <ChallengesPanel compact />
        </div>
      </div>

      <BreachRadarPanel compact />
      <DataMap compact />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ShadowScanPanel compact />
        <PermissionsPanel compact />
      </div>

      <SocialCleanupPanel compact />
      <DeletionBotPanel compact />
    </div>
  )
}