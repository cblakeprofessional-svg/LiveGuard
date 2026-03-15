'use client'

import { useEffect, useState } from 'react'
import { Search, Mail, Shield, Lock, CheckCircle2, LogOut } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { PrivacyBanner } from '@/components/privacy-banner'
import { getCurrentSession, signOutCurrentUser } from '@/services/auth.service'
import { connectGoogleMailbox } from '@/services/shadow-scan.service'

interface ShadowScanPanelProps {
  compact?: boolean
}

type ConnectionStatus =
  | 'loading'
  | 'disconnected'
  | 'connecting'
  | 'connected'

export function ShadowScanPanel({ compact = false }: ShadowScanPanelProps) {
  const [connectionStatus, setConnectionStatus] =
    useState<ConnectionStatus>('loading')
  const [userEmail, setUserEmail] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  async function detectSession() {
    try {
      const session = await getCurrentSession()

      if (session?.user) {
        setUserEmail(session.user.email ?? '')
        setConnectionStatus('connected')
      } else {
        setUserEmail('')
        setConnectionStatus('disconnected')
      }
    } catch {
      setUserEmail('')
      setConnectionStatus('disconnected')
    }
  }

  useEffect(() => {
    void detectSession()
  }, [])

  async function handleGoogleConnect() {
    try {
      setErrorMessage('')
      setConnectionStatus('connecting')
      await connectGoogleMailbox()
    } catch (error) {
      setConnectionStatus('disconnected')
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Google sign-in failed.'
      )
    }
  }

  async function handleSignOut() {
    try {
      await signOutCurrentUser()
      setUserEmail('')
      setConnectionStatus('disconnected')
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Sign out failed.'
      )
    }
  }

  if (connectionStatus === 'loading') {
    return (
      <div className="glass-card rounded-xl p-5">
        <div className="flex items-center gap-2 mb-4">
          <Search className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-semibold">Shadow Scan</h3>
        </div>

        <div className="text-center py-10">
          <div className="h-10 w-10 rounded-full border-4 border-primary border-t-transparent animate-spin mx-auto mb-4" />
          <p className="text-sm text-muted-foreground">
            Checking sign-in status...
          </p>
        </div>
      </div>
    )
  }

  if (connectionStatus === 'disconnected') {
    return (
      <div className="glass-card rounded-xl p-5">
        <div className="flex items-center gap-2 mb-6">
          <Search className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-semibold">Shadow Scan</h3>
        </div>

        {!compact && (
          <PrivacyBanner variant="full" className="mb-6" />
        )}

        <div className="space-y-4">
          <div className="text-center py-6">
            <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
              <Mail className="h-8 w-8 text-primary" />
            </div>

            <h4 className="text-lg font-semibold mb-2">
              Sign in with Google
            </h4>

            <p className="text-sm text-muted-foreground max-w-md mx-auto mb-6">
              This test only checks Google login through Supabase.
              Shadow Scan is paused for now, so DigiTrails will not
              request Gmail mailbox access yet.
            </p>

            <Button
              variant="outline"
              onClick={handleGoogleConnect}
              className="gap-2 min-w-[180px]"
              disabled={connectionStatus === 'connecting'}
            >
              {connectionStatus === 'connecting'
                ? 'Connecting...'
                : 'Continue with Google'}
            </Button>
          </div>

          <div className="border-t border-border pt-4">
            <div className="flex items-start gap-3 text-sm text-muted-foreground">
              <Lock className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" />

              <div>
                <p className="font-medium text-foreground mb-1">
                  What this test does:
                </p>

                <ul className="space-y-1">
                  <li>Signs the user in with Google</li>
                  <li>Creates a Supabase session</li>
                  <li>Returns the user to DigiTrails</li>
                </ul>
              </div>
            </div>
          </div>

          {errorMessage && (
            <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
              {errorMessage}
            </div>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="glass-card rounded-xl p-5">
      <div className="flex items-center justify-between mb-4 gap-3">
        <div className="flex items-center gap-2">
          <Search className="h-5 w-5 text-primary" />

          <h3 className="text-lg font-semibold">
            Shadow Scan
          </h3>

          <span className="text-xs text-muted-foreground bg-secondary px-2 py-0.5 rounded-full">
            login connected
          </span>
        </div>

        {!compact && (
          <Button
            variant="ghost"
            size="sm"
            onClick={handleSignOut}
            className="gap-2"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </Button>
        )}
      </div>

      <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
            <CheckCircle2 className="h-5 w-5 text-primary" />
          </div>

          <div className="min-w-0">
            <p className="font-medium">
              Google login is working
            </p>

            <p className="text-sm text-muted-foreground mt-1 break-all">
              Signed in as {userEmail || 'authenticated user'}
            </p>

            <p className="text-sm text-muted-foreground mt-3">
              Shadow Scan is temporarily paused until Gmail
              mailbox scopes are added back later.
            </p>
          </div>
        </div>
      </div>

      {!compact && (
        <div className="mt-4 rounded-lg bg-secondary/50 border border-border p-4">
          <div className="flex items-start gap-3">
            <Shield className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" />

            <div>
              <p className="font-medium text-sm">
                Current mode
              </p>

              <p className="text-sm text-muted-foreground mt-1">
                Authentication only. No Gmail mailbox access
                is being requested in this test.
              </p>
            </div>
          </div>
        </div>
      )}

      {errorMessage && (
        <div className="mt-4 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          {errorMessage}
        </div>
      )}
    </div>
  )
}