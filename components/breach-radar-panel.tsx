'use client'

import { useEffect, useState } from 'react'
import {
  Radar,
  AlertTriangle,
  CheckCircle,
  Clock,
  Shield,
  Mail,
  Lock,
  KeyRound,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Breach, MonitoredEmail } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { PrivacyBanner } from '@/components/privacy-banner'
import {
  addMonitoredEmail,
  checkPasswordPwned,
  listBreaches,
  listMonitoredEmails,
  removeMonitoredEmail,
  syncBreachesWithHibp,
  updateBreachStatus,
} from '@/services/breaches.service'
import { emitDataChanged, subscribeToDataChanges } from '@/lib/data-events'

interface BreachRadarPanelProps {
  compact?: boolean
}

export function BreachRadarPanel({ compact = false }: BreachRadarPanelProps) {
  const [breaches, setBreaches] = useState<Breach[]>([])
  const [monitoredEmails, setMonitoredEmails] = useState<MonitoredEmail[]>([])
  const [newEmail, setNewEmail] = useState('')
  const [passwordValue, setPasswordValue] = useState('')
  const [passwordResult, setPasswordResult] = useState<{
    pwned: boolean
    count: number
  } | null>(null)
  const [isChecking, setIsChecking] = useState(false)
  const [hasSetup, setHasSetup] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  async function loadState() {
    try {
      const [breachData, monitored] = await Promise.all([
        listBreaches(),
        listMonitoredEmails(),
      ])

      setBreaches(breachData)
      setMonitoredEmails(monitored)
      setHasSetup(monitored.length > 0)
    } catch {
      setBreaches([])
      setMonitoredEmails([])
      setHasSetup(false)
    }
  }

  useEffect(() => {
    void loadState()

    return subscribeToDataChanges(() => {
      void loadState()
    })
  }, [])

  const displayBreaches = compact ? breaches.slice(0, 3) : breaches

  const getSeverityStyles = (severity: Breach['severity']) => {
    switch (severity) {
      case 'critical':
        return {
          badge: 'bg-destructive text-destructive-foreground',
          icon: <AlertTriangle className="h-4 w-4" />,
          border: 'border-destructive/50',
        }

      case 'high':
        return {
          badge: 'bg-destructive/80 text-destructive-foreground',
          icon: <AlertTriangle className="h-4 w-4" />,
          border: 'border-destructive/30',
        }

      case 'medium':
        return {
          badge: 'bg-warning text-warning-foreground',
          icon: <Shield className="h-4 w-4" />,
          border: 'border-warning/30',
        }

      default:
        return {
          badge: 'bg-muted text-muted-foreground',
          icon: <Clock className="h-4 w-4" />,
          border: 'border-border',
        }
    }
  }

  const getStatusIcon = (status: Breach['status']) => {
    switch (status) {
      case 'new':
        return <span className="h-2 w-2 rounded-full bg-destructive animate-pulse" />
      case 'acknowledged':
        return <span className="h-2 w-2 rounded-full bg-warning" />
      default:
        return <CheckCircle className="h-4 w-4 text-primary" />
    }
  }

  async function handleAcknowledge(id: string) {
    await updateBreachStatus(id, 'acknowledged')
    emitDataChanged()
    await loadState()
  }

  async function handleResolve(id: string) {
    await updateBreachStatus(id, 'resolved')
    emitDataChanged()
    await loadState()
  }

  async function handleAddEmail() {
    if (!newEmail.trim()) return

    setErrorMessage('')
    setIsChecking(true)

    try {
      await addMonitoredEmail(newEmail.trim())
      setNewEmail('')
      emitDataChanged()
      await loadState()
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Could not add email.')
    } finally {
      setIsChecking(false)
    }
  }

  async function handleRemoveEmail(email: string) {
    await removeMonitoredEmail(email)
    emitDataChanged()
    await loadState()
  }

  async function handleRunSync() {
    setErrorMessage('')
    setIsChecking(true)

    try {
      await syncBreachesWithHibp(monitoredEmails.map((item) => item.email))
      emitDataChanged()
      await loadState()
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Breach sync failed.'
      )
    } finally {
      setIsChecking(false)
    }
  }

  async function handlePasswordCheck() {
    if (!passwordValue) return

    setErrorMessage('')
    setIsChecking(true)

    try {
      const result = await checkPasswordPwned(passwordValue)
      setPasswordResult(result)
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Password check failed.'
      )
    } finally {
      setIsChecking(false)
    }
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diff = now.getTime() - date.getTime()

    const hours = Math.floor(diff / (1000 * 60 * 60))
    const days = Math.floor(hours / 24)

    if (hours < 1) return 'Just now'
    if (hours < 24) return `${hours}h ago`
    if (days < 7) return `${days}d ago`

    return date.toLocaleDateString()
  }

  if (compact && !hasSetup && breaches.length === 0) {
    return (
      <div className="glass-card rounded-xl p-5">
        <div className="flex items-center gap-2 mb-3">
          <Radar className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-semibold">Breach Radar</h3>
        </div>

        <div className="rounded-lg border border-border bg-secondary/40 p-4 text-sm text-muted-foreground">
          No monitored emails yet. Open Breach Radar to add email addresses or run a password check.
        </div>
      </div>
    )
  }

  if (!hasSetup && !compact) {
    return (
      <div className="glass-card rounded-xl p-5">
        <div className="flex items-center gap-2 mb-6">
          <Radar className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-semibold">Breach Radar</h3>
        </div>

        <PrivacyBanner variant="full" className="mb-6" />

        <div className="space-y-6">
          <div className="text-center py-4">
            <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
              <Mail className="h-8 w-8 text-primary" />
            </div>

            <h4 className="text-lg font-semibold mb-2">Monitor Your Email Addresses</h4>

            <p className="text-sm text-muted-foreground max-w-md mx-auto">
              Add addresses you want to monitor. Automatic email breach lookups require the optional HIBP API key. Password breach checks are already free.
            </p>
          </div>

          <div className="rounded-lg bg-secondary/50 border border-border p-4">
            <div className="flex items-start gap-3 mb-4">
              <Lock className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" />

              <div>
                <p className="font-medium text-sm">How it works:</p>

                <p className="text-sm text-muted-foreground mt-1">
                  DigiTrails stores monitored emails in Supabase and can sync breach results when a HIBP API key is configured.
                </p>
              </div>
            </div>

            <div className="flex gap-2">
              <Input
                type="email"
                placeholder="Enter email to monitor..."
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && void handleAddEmail()}
                className="flex-1"
              />

              <Button onClick={handleAddEmail} disabled={!newEmail || isChecking}>
                {isChecking ? 'Saving…' : 'Add Email'}
              </Button>
            </div>
          </div>

          <div className="rounded-lg bg-secondary/50 border border-border p-4">
            <div className="flex items-start gap-3 mb-4">
              <KeyRound className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" />

              <div>
                <p className="font-medium text-sm">Free password breach check</p>
                <p className="text-sm text-muted-foreground mt-1">
                  This uses the k-anonymity password range check and does not send your full password to the API.
                </p>
              </div>
            </div>

            <div className="flex gap-2">
              <Input
                type="password"
                placeholder="Check a password..."
                value={passwordValue}
                onChange={(e) => setPasswordValue(e.target.value)}
                className="flex-1"
              />
              <Button onClick={handlePasswordCheck} disabled={!passwordValue || isChecking}>
                {isChecking ? 'Checking…' : 'Check'}
              </Button>
            </div>

            {passwordResult && (
              <div
                className={cn(
                  'mt-3 rounded-lg border p-3 text-sm',
                  passwordResult.pwned
                    ? 'border-destructive/30 bg-destructive/10 text-destructive'
                    : 'border-primary/30 bg-primary/10 text-primary'
                )}
              >
                {passwordResult.pwned
                  ? `This password appears in ${passwordResult.count.toLocaleString()} breach records.`
                  : 'No breach match was found for this password.'}
              </div>
            )}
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
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Radar className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-semibold">Breach Radar</h3>
          <span className="text-xs text-muted-foreground bg-secondary px-2 py-0.5 rounded-full">
            {breaches.filter((b) => b.status === 'new').length} new alerts
          </span>
        </div>
      </div>

      {!compact && (
        <div className="space-y-4 mb-4">
          <div className="rounded-lg bg-primary/5 border border-primary/20 p-3">
            <div className="flex items-center gap-2 mb-2">
              <Shield className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium">Monitoring</span>
            </div>

            <div className="flex flex-wrap gap-2">
              {monitoredEmails.length === 0 ? (
                <span className="text-sm text-muted-foreground">No monitored emails yet.</span>
              ) : (
                monitoredEmails.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => void handleRemoveEmail(item.email)}
                    className="text-xs px-2 py-1 rounded-full bg-secondary hover:bg-secondary/70"
                  >
                    {item.email}
                  </button>
                ))
              )}
            </div>

            <div className="flex gap-2 mt-3">
              <Input
                type="email"
                placeholder="Add another email..."
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                className="flex-1"
              />
              <Button onClick={handleAddEmail} disabled={!newEmail || isChecking}>
                Add
              </Button>
              <Button
                variant="outline"
                onClick={handleRunSync}
                disabled={isChecking || monitoredEmails.length === 0}
              >
                {isChecking ? 'Checking…' : 'Run Sync'}
              </Button>
            </div>
          </div>

          <div className="rounded-lg bg-secondary/50 border border-border p-4">
            <div className="flex items-center gap-2 mb-3">
              <KeyRound className="h-4 w-4 text-primary" />
              <p className="text-sm font-medium">Free password breach check</p>
            </div>

            <div className="flex gap-2">
              <Input
                type="password"
                placeholder="Check a password..."
                value={passwordValue}
                onChange={(e) => setPasswordValue(e.target.value)}
                className="flex-1"
              />
              <Button onClick={handlePasswordCheck} disabled={!passwordValue || isChecking}>
                Check
              </Button>
            </div>

            {passwordResult && (
              <div
                className={cn(
                  'mt-3 rounded-lg border p-3 text-sm',
                  passwordResult.pwned
                    ? 'border-destructive/30 bg-destructive/10 text-destructive'
                    : 'border-primary/30 bg-primary/10 text-primary'
                )}
              >
                {passwordResult.pwned
                  ? `This password appears in ${passwordResult.count.toLocaleString()} breach records.`
                  : 'No breach match was found for this password.'}
              </div>
            )}
          </div>
        </div>
      )}

      {errorMessage && (
        <div className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          {errorMessage}
        </div>
      )}

      {displayBreaches.length === 0 ? (
        <div className="rounded-lg border border-border bg-secondary/40 p-4 text-sm text-muted-foreground">
          No breach records yet.
        </div>
      ) : (
        <div className="space-y-3">
          {displayBreaches.map((breach) => {
            const styles = getSeverityStyles(breach.severity)

            return (
              <div
                key={breach.id}
                className={cn(
                  'p-4 rounded-lg bg-secondary/50 border transition-all duration-300',
                  styles.border
                )}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span
                        className={cn(
                          'text-xs px-2 py-0.5 rounded-full font-medium flex items-center gap-1',
                          styles.badge
                        )}
                      >
                        {styles.icon}
                        {breach.severity}
                      </span>

                      <span className="text-xs text-muted-foreground">{breach.source}</span>
                      {getStatusIcon(breach.status)}
                    </div>

                    <p className="text-sm font-medium">{breach.email}</p>

                    <div className="flex flex-wrap gap-1 mt-2">
                      {breach.data_types.map((type, i) => (
                        <span
                          key={i}
                          className="text-xs text-muted-foreground bg-background px-2 py-0.5 rounded"
                        >
                          {type}
                        </span>
                      ))}
                    </div>

                    <p className="text-xs text-muted-foreground mt-2">
                      {formatDate(breach.date)}
                    </p>
                  </div>

                  {breach.status !== 'resolved' && (
                    <div className="flex flex-col gap-1">
                      {breach.status === 'new' && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => void handleAcknowledge(breach.id)}
                          className="text-xs h-7 text-warning hover:bg-warning/10"
                        >
                          Acknowledge
                        </Button>
                      )}

                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => void handleResolve(breach.id)}
                        className="text-xs h-7 text-primary hover:bg-primary/10"
                      >
                        Resolve
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}