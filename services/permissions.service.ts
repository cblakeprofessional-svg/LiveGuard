import { createClient } from '@/lib/supabase/client'
import type { PermissionRecord, RiskLevel } from '@/lib/types'
import { getCurrentUserOrThrow } from '@/services/auth.service'

const WEB_PERMISSIONS = [
  'camera',
  'microphone',
  'geolocation',
  'notifications',
] as const

type WebPermissionName = (typeof WEB_PERMISSIONS)[number]

export interface SitePermissionRequestResult {
  camera: boolean
  microphone: boolean
  geolocation: boolean
  notifications: boolean
}

function humanizePermission(name: WebPermissionName) {
  switch (name) {
    case 'geolocation':
      return 'Location'
    case 'notifications':
      return 'Notifications'
    case 'microphone':
      return 'Microphone'
    default:
      return 'Camera'
  }
}

function toIcon(name: WebPermissionName) {
  switch (name) {
    case 'geolocation':
      return 'map-pin'
    case 'notifications':
      return 'bell'
    case 'microphone':
      return 'mic'
    default:
      return 'camera'
  }
}

function toRiskLevel(name: WebPermissionName, state: PermissionState): RiskLevel {
  if (state !== 'granted') return 'low'

  if (name === 'camera' || name === 'microphone' || name === 'geolocation') {
    return 'high'
  }

  return 'medium'
}

export async function requestSitePermissions(): Promise<SitePermissionRequestResult> {
  const results: SitePermissionRequestResult = {
    camera: false,
    microphone: false,
    geolocation: false,
    notifications: false,
  }

  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return results
  }

  if (navigator.mediaDevices?.getUserMedia) {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: true,
      })

      results.camera = true
      results.microphone = true

      stream.getTracks().forEach((track) => track.stop())
    } catch {
      // ignore
    }
  }

  if ('geolocation' in navigator) {
    await new Promise<void>((resolve) => {
      navigator.geolocation.getCurrentPosition(
        () => {
          results.geolocation = true
          resolve()
        },
        () => {
          resolve()
        },
        {
          timeout: 5000,
          maximumAge: 0,
        }
      )
    })
  }

  if (typeof Notification !== 'undefined' && 'requestPermission' in Notification) {
    try {
      const permission = await Notification.requestPermission()
      results.notifications = permission === 'granted'
    } catch {
      // ignore
    }
  }

  return results
}

export async function scanBrowserPermissions() {
  const results: Array<
    Omit<PermissionRecord, 'id' | 'user_id' | 'created_at' | 'updated_at'>
  > = []

  if (typeof navigator === 'undefined' || !('permissions' in navigator)) {
    return results
  }

  for (const permissionName of WEB_PERMISSIONS) {
    try {
      const status = await navigator.permissions.query({
        name: permissionName as PermissionName,
      })

      results.push({
        app_name: humanizePermission(permissionName),
        permissions: [permissionName],
        risk_level: toRiskLevel(permissionName, status.state),
        last_accessed: `Browser state: ${status.state}`,
        icon: toIcon(permissionName),
        source: 'browser',
      })
    } catch {
      // unsupported permission query in this browser
    }
  }

  return results
}

export async function savePermissionScan(
  records: Array<
    Omit<PermissionRecord, 'id' | 'user_id' | 'created_at' | 'updated_at'>
  >
) {
  const user = await getCurrentUserOrThrow()
  const supabase = createClient()

  const payload = records.map((record) => ({
    ...record,
    user_id: user.id,
  }))

  const { data, error } = await supabase
    .from('permission_records')
    .upsert(payload, { onConflict: 'user_id,app_name' })
    .select('*')

  if (error) throw error

  return (data ?? []) as PermissionRecord[]
}

export async function listPermissionRecords() {
  const user = await getCurrentUserOrThrow()
  const supabase = createClient()

  const { data, error } = await supabase
    .from('permission_records')
    .select('*')
    .eq('user_id', user.id)
    .order('updated_at', { ascending: false })

  if (error) throw error

  return (data ?? []) as PermissionRecord[]
}

export async function markPermissionSafe(id: string) {
  const supabase = createClient()

  const { error } = await supabase
    .from('permission_records')
    .update({ risk_level: 'low' })
    .eq('id', id)

  if (error) throw error
}

export async function deletePermissionRecord(id: string) {
  const supabase = createClient()

  const { error } = await supabase
    .from('permission_records')
    .delete()
    .eq('id', id)

  if (error) throw error
}
