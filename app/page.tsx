'use client'

import { useState, useEffect } from 'react'
import { Sidebar } from '@/components/sidebar'
import { DashboardView } from '@/components/dashboard-view'
import { ShadowScanPanel } from '@/components/shadow-scan-panel'
import { PermissionsPanel } from '@/components/permissions-panel'
import { SocialCleanupPanel } from '@/components/social-cleanup-panel'
import { BreachRadarPanel } from '@/components/breach-radar-panel'
import { SettingsView } from '@/components/settings-view'
import { DataMap } from '@/components/data-map'
import { ChallengesPanel } from '@/components/challenges-panel'
import { DeletionBotPanel } from '@/components/deletion-bot-panel'
import { Search, Shield, MessageSquare, Radar, Trash2 } from 'lucide-react'
import { getCurrentSession } from '@/services/auth.service'
import { ensureUserBootstrap } from '@/services/bootstrap.service'

export default function Home() {
  const [activeView, setActiveView] = useState('dashboard')
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    let active = true

    async function initialize() {
      try {
        const session = await getCurrentSession()

        if (!active) return

        if (session?.user) {
          await ensureUserBootstrap()
        }
      } catch {
        // ignore bootstrap failures on initial load
      } finally {
        if (active) {
          setMounted(true)
        }
      }
    }

    void initialize()

    return () => {
      active = false
    }
  }, [])

  if (!mounted) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="h-8 w-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="mt-4 text-muted-foreground">Loading DigiTrails...</p>
        </div>
      </div>
    )
  }

  const renderContent = () => {
    switch (activeView) {
      case 'dashboard':
        return <DashboardView />

      case 'shadow-scan':
        return (
          <div className="space-y-6">
            <div>
              <div className="flex items-center gap-2">
                <Search className="h-6 w-6 text-primary" />
                <h1 className="text-3xl font-bold">Shadow Scan</h1>
              </div>
              <p className="text-muted-foreground mt-1">
                Sign in now. Mailbox scanning can be re-enabled later.
              </p>
            </div>
            <ShadowScanPanel />
          </div>
        )

      case 'permissions':
        return (
          <div className="space-y-6">
            <div>
              <div className="flex items-center gap-2">
                <Shield className="h-6 w-6 text-primary" />
                <h1 className="text-3xl font-bold">Permissions Auditor</h1>
              </div>
              <p className="text-muted-foreground mt-1">
                Review and manage browser permissions
              </p>
            </div>
            <PermissionsPanel />
          </div>
        )

      case 'social-cleanup':
        return (
          <div className="space-y-6">
            <div>
              <div className="flex items-center gap-2">
                <MessageSquare className="h-6 w-6 text-primary" />
                <h1 className="text-3xl font-bold">Social Cleanup</h1>
              </div>
              <p className="text-muted-foreground mt-1">
                Analyze uploaded exports or pasted post content
              </p>
            </div>
            <SocialCleanupPanel />
            <ChallengesPanel />
          </div>
        )

      case 'breach-radar':
        return (
          <div className="space-y-6">
            <div>
              <div className="flex items-center gap-2">
                <Radar className="h-6 w-6 text-primary" />
                <h1 className="text-3xl font-bold">Breach Radar</h1>
              </div>
              <p className="text-muted-foreground mt-1">
                Monitor breach activity and run password checks
              </p>
            </div>
            <BreachRadarPanel />
            <DataMap />
          </div>
        )

      case 'deletion-bot':
        return (
          <div className="space-y-6">
            <div>
              <div className="flex items-center gap-2">
                <Trash2 className="h-6 w-6 text-primary" />
                <h1 className="text-3xl font-bold">Right to Be Forgotten</h1>
              </div>
              <p className="text-muted-foreground mt-1">
                Generate and track deletion requests
              </p>
            </div>
            <DeletionBotPanel />
          </div>
        )

      case 'settings':
        return <SettingsView />

      default:
        return <DashboardView />
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <Sidebar activeView={activeView} onViewChange={setActiveView} />

      <main className="lg:ml-64 min-h-screen">
        <div className="p-4 lg:p-8 pt-16 lg:pt-8">{renderContent()}</div>
      </main>
    </div>
  )
}