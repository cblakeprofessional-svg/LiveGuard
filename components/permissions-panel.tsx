'use client'

import { useEffect, useState } from 'react'
import {
  Shield,
  AlertTriangle,
  CheckCircle,
  Monitor,
  Lock,
  Bell,
  MapPin,
  Mic,
  Camera,
  KeyRound,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import type { PermissionRecord } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { PrivacyBanner } from '@/components/privacy-banner'
import {
  deletePermissionRecord,
  listPermissionRecords,
  markPermissionSafe,
  requestSitePermissions,
  savePermissionScan,
  scanBrowserPermissions,
  type SitePermissionRequestResult,
} from '@/services/permissions.service'
import { emitDataChanged, subscribeToDataChanges } from '@/lib/data-events'

interface PermissionsPanelProps {
  compact?: boolean
}

const iconMap: Record<string, React.ReactNode> = {
  bell: <Bell className="h-5 w-5" />,
  'map-pin': <MapPin className="h-5 w-5" />,
  mic: <Mic className="h-5 w-5" />,
  camera: <Camera className="h-5 w-5" />,
}

export function PermissionsPanel({ compact = false }: PermissionsPanelProps) {
  const [permissions, setPermissions] = useState<PermissionRecord[]>([])
  const [isScanning, setIsScanning] = useState(false)
  const [hasScanned, setHasScanned] = useState(false)
  const [requestSummary, setRequestSummary] =
    useState<SitePermissionRequestResult | null>(null)
  const [errorMessage, setErrorMessage] = useState('')

  async function loadPermissions() {
    try {
      const data = await listPermissionRecords()
      setPermissions(data)
      setHasScanned(data.length > 0)
    } catch {
      setPermissions([])
    }
  }

  useEffect(() => {
    void loadPermissions()

    return subscribeToDataChanges(() => {
      void loadPermissions()
    })
  }, [])

  const displayPermissions = compact ? permissions.slice(0, 4) : permissions

  const getRiskStyles = (level: PermissionRecord['risk_level']) => {
    switch (level) {
      case 'high':
        return {
          badge: 'bg-destructive/10 text-destructive border-destructive/30',
          icon: <AlertTriangle className="h-4 w-4" />,
        }

      case 'medium':
        return {
          badge: 'bg-warning/10 text-warning border-warning/30',
          icon: <Shield className="h-4 w-4" />,
        }

      default:
        return {
          badge: 'bg-primary/10 text-primary border-primary/30',
          icon: <CheckCircle className="h-4 w-4" />,
        }
    }
  }

  async function handleMarkSafe(id: string) {
    await markPermissionSafe(id)
    emitDataChanged()
    await loadPermissions()
  }

  async function handleDelete(id: string) {
    await deletePermissionRecord(id)
    emitDataChanged()
    await loadPermissions()
  }

  async function handleScanPermissions() {
    setErrorMessage('')
    setIsScanning(true)

    try {
      const scan = await scanBrowserPermissions()
      await savePermissionScan(scan)
      setHasScanned(true)
      emitDataChanged()
      await loadPermissions()
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Could not scan permissions.'
      )
    } finally {
      setIsScanning(false)
    }
  }

  async function handleRequestPermissions() {
    setErrorMessage('')
    setIsScanning(true)

    try {
      const summary = await requestSitePermissions()
      setRequestSummary(summary)

      const scan = await scanBrowserPermissions()
      await savePermissionScan(scan)

      setHasScanned(true)
      emitDataChanged()
      await loadPermissions()
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Could not request permissions.'
      )
    } finally {
      setIsScanning(false)
    }
  }

  if (compact && !hasScanned) {
    return (
      <div className="glass-card rounded-xl p-5">
        <div className="flex items-center gap-2 mb-3">
          <Shield className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-semibold">Permission Auditor</h3>
        </div>

        <div className="rounded-lg border border-border bg-secondary/40 p-4 text-sm text-muted-foreground">
          No permission scan has been run yet. Open Permissions and test permissions on DigiTrails directly.
        </div>
      </div>
    )
  }

  if (!hasScanned && !compact) {
    return (
      <div className="glass-card rounded-xl p-5">
        <div className="flex items-center gap-2 mb-6">
          <Shield className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-semibold">Permission Auditor</h3>
        </div>

        <PrivacyBanner variant="full" className="mb-6" />

        {isScanning ? (
          <div className="text-center py-12">
            <div className="h-12 w-12 rounded-full border-4 border-primary border-t-transparent animate-spin mx-auto mb-4" />
            <p className="text-muted-foreground">Testing and scanning DigiTrails permissions…</p>
            <p className="text-xs text-muted-foreground mt-2">
              This checks permissions for this DigiTrails site, not another tab.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="text-center py-4">
              <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                <Monitor className="h-8 w-8 text-primary" />
              </div>

              <h4 className="text-lg font-semibold mb-2">Test Permissions in DigiTrails</h4>

              <p className="text-sm text-muted-foreground max-w-md mx-auto">
                Run the permission prompts here inside DigiTrails, then scan the saved permission states for this site.
              </p>
            </div>

            <div className="rounded-lg bg-secondary/50 border border-border p-4">
              <div className="flex items-start gap-3">
                <Lock className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium text-sm mb-2">This page can test:</p>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="text-sm text-muted-foreground">Camera</div>
                    <div className="text-sm text-muted-foreground">Microphone</div>
                    <div className="text-sm text-muted-foreground">Location</div>
                    <div className="text-sm text-muted-foreground">Notifications</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <Button onClick={handleRequestPermissions} className="w-full gap-2">
                <KeyRound className="h-4 w-4" />
                Request Permissions Here
              </Button>

              <Button onClick={handleScanPermissions} variant="outline" className="w-full gap-2">
                <Shield className="h-4 w-4" />
                Scan Current Site Permissions
              </Button>
            </div>

            {errorMessage && (
              <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
                {errorMessage}
              </div>
            )}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="glass-card rounded-xl p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Shield className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-semibold">Permission Auditor</h3>
          <span className="text-xs text-muted-foreground bg-secondary px-2 py-0.5 rounded-full">
            {permissions.filter((p) => p.risk_level === 'high').length} high risk
          </span>
        </div>

        {!compact && (
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={handleRequestPermissions}>
              Test Here
            </Button>
            <Button size="sm" variant="outline" onClick={handleScanPermissions}>
              Rescan
            </Button>
          </div>
        )}
      </div>

      {!compact && requestSummary && (
        <div className="mb-4 rounded-lg border border-primary/20 bg-primary/5 p-4">
          <p className="text-sm font-medium mb-2">Latest DigiTrails permission test</p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
            <div>Camera: {requestSummary.camera ? 'granted' : 'not granted'}</div>
            <div>Microphone: {requestSummary.microphone ? 'granted' : 'not granted'}</div>
            <div>Location: {requestSummary.geolocation ? 'granted' : 'not granted'}</div>
            <div>Notifications: {requestSummary.notifications ? 'granted' : 'not granted'}</div>
          </div>
        </div>
      )}

      {errorMessage && (
        <div className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          {errorMessage}
        </div>
      )}

      {displayPermissions.length === 0 ? (
        <div className="rounded-lg border border-border bg-secondary/40 p-4 text-sm text-muted-foreground">
          No browser permissions were recorded yet.
        </div>
      ) : (
        <div className="space-y-3">
          {displayPermissions.map((permission) => {
            const styles = getRiskStyles(permission.risk_level)

            return (
              <div
                key={permission.id}
                className="flex items-center justify-between p-4 rounded-lg bg-secondary/50 border border-border transition-all duration-300 hover:border-primary/30"
              >
                <div className="flex items-center gap-4">
                  <div
                    className={cn(
                      'h-10 w-10 rounded-lg flex items-center justify-center',
                      permission.risk_level === 'high'
                        ? 'bg-destructive/10 text-destructive'
                        : permission.risk_level === 'medium'
                          ? 'bg-warning/10 text-warning'
                          : 'bg-primary/10 text-primary'
                    )}
                  >
                    {iconMap[permission.icon] ?? <Shield className="h-5 w-5" />}
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{permission.app_name}</span>

                      <span
                        className={cn(
                          'text-xs px-2 py-0.5 rounded-full border flex items-center gap-1',
                          styles.badge
                        )}
                      >
                        {styles.icon}
                        {permission.risk_level} risk
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1 mt-1">
                      {permission.permissions.map((perm, i) => (
                        <span
                          key={i}
                          className="text-xs text-muted-foreground bg-background px-2 py-0.5 rounded"
                        >
                          {perm}
                        </span>
                      ))}
                    </div>

                    <p className="text-xs text-muted-foreground mt-1">
                      {permission.last_accessed ?? 'No permission metadata'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => void handleMarkSafe(permission.id)}
                    className="text-primary hover:bg-primary/10"
                  >
                    Safe
                  </Button>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => void handleDelete(permission.id)}
                    className="text-destructive hover:bg-destructive/10"
                  >
                    Remove
                  </Button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}