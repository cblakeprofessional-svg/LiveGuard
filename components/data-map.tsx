'use client'

import { useEffect, useMemo, useState } from 'react'
import { Globe, MapPin, AlertTriangle, Shield, Database } from 'lucide-react'
import { listAccounts } from '@/services/accounts.service'
import { listBreaches } from '@/services/breaches.service'
import { listSocialPosts } from '@/services/social.service'
import type { Account, Breach, SocialPost } from '@/lib/types'
import { cn } from '@/lib/utils'
import { subscribeToDataChanges } from '@/lib/data-events'

interface DataMapProps {
  compact?: boolean
}

interface LocationCard {
  id: string
  platform: string
  country: string
  city: string
  risk: 'low' | 'medium' | 'high'
}

const PLATFORM_LOCATIONS: Record<string, { country: string; city: string }> = {
  Google: { country: 'United States', city: 'Iowa' },
  Microsoft: { country: 'United States', city: 'Virginia' },
  Amazon: { country: 'United States', city: 'Oregon' },
  Meta: { country: 'United States', city: 'California' },
  Facebook: { country: 'United States', city: 'California' },
  Instagram: { country: 'United States', city: 'California' },
  LinkedIn: { country: 'United States', city: 'California' },
  GitHub: { country: 'United States', city: 'Virginia' },
  Spotify: { country: 'Sweden', city: 'Stockholm' },
  Dropbox: { country: 'United States', city: 'California' },
  Netflix: { country: 'United States', city: 'California' },
  Yahoo: { country: 'United States', city: 'California' },
  X: { country: 'United States', city: 'Texas' },
  Twitter: { country: 'United States', city: 'Texas' },
}

function getRiskForPlatform(platform: string, breaches: Breach[]) {
  const matched = breaches.filter((breach) =>
    breach.source.toLowerCase().includes(platform.toLowerCase())
  )

  if (matched.some((breach) => breach.severity === 'critical' || breach.severity === 'high')) {
    return 'high' as const
  }

  if (matched.some((breach) => breach.severity === 'medium')) {
    return 'medium' as const
  }

  return 'low' as const
}

export function DataMap({ compact = false }: DataMapProps) {
  const [accounts, setAccounts] = useState<Account[]>([])
  const [breaches, setBreaches] = useState<Breach[]>([])
  const [socialPosts, setSocialPosts] = useState<SocialPost[]>([])

  useEffect(() => {
    let active = true

    async function load() {
      try {
        const [accountData, breachData, socialData] = await Promise.all([
          listAccounts(),
          listBreaches(),
          listSocialPosts(),
        ])

        if (!active) return

        setAccounts(accountData)
        setBreaches(breachData)
        setSocialPosts(socialData)
      } catch {
        if (!active) return

        setAccounts([])
        setBreaches([])
        setSocialPosts([])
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

  const locations = useMemo<LocationCard[]>(() => {
    const platforms = new Set<string>()

    accounts.forEach((account) => platforms.add(account.platform))
    socialPosts.forEach((post) => platforms.add(post.platform))

    return [...platforms].map((platform) => {
      const location = PLATFORM_LOCATIONS[platform] ?? {
        country: 'Unknown Region',
        city: 'Unknown',
      }

      return {
        id: platform,
        platform,
        country: location.country,
        city: location.city,
        risk: getRiskForPlatform(platform, breaches),
      }
    })
  }, [accounts, breaches, socialPosts])

  const displayLocations = compact ? locations.slice(0, 4) : locations

  const riskStyles = (risk: 'low' | 'medium' | 'high') => {
    switch (risk) {
      case 'high':
        return 'border-destructive/30 bg-destructive/5 text-destructive'
      case 'medium':
        return 'border-warning/30 bg-warning/5 text-warning'
      default:
        return 'border-primary/30 bg-primary/5 text-primary'
    }
  }

  const totalCountries = new Set(locations.map((item) => item.country)).size
  const highRiskCount = locations.filter((item) => item.risk === 'high').length

  if (compact && displayLocations.length === 0) {
    return (
      <div className="glass-card rounded-xl p-5">
        <div className="flex items-center gap-2 mb-3">
          <Globe className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-semibold">Interactive Data Map</h3>
        </div>

        <div className="rounded-lg border border-border bg-secondary/40 p-4 text-sm text-muted-foreground">
          No provider locations to map yet.
        </div>
      </div>
    )
  }

  return (
    <div className="glass-card rounded-xl p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Globe className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-semibold">Interactive Data Map</h3>
        </div>

        <span className="text-xs text-muted-foreground bg-secondary px-2 py-0.5 rounded-full">
          {locations.length} providers
        </span>
      </div>

      {!compact && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
          <div className="rounded-lg border border-border bg-secondary/40 p-4">
            <div className="flex items-center gap-2 mb-1">
              <Database className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium">Connected Services</span>
            </div>
            <p className="text-2xl font-bold">{locations.length}</p>
          </div>

          <div className="rounded-lg border border-border bg-secondary/40 p-4">
            <div className="flex items-center gap-2 mb-1">
              <MapPin className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium">Countries</span>
            </div>
            <p className="text-2xl font-bold">{totalCountries}</p>
          </div>

          <div className="rounded-lg border border-border bg-secondary/40 p-4">
            <div className="flex items-center gap-2 mb-1">
              <AlertTriangle className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium">High Risk Regions</span>
            </div>
            <p className="text-2xl font-bold">{highRiskCount}</p>
          </div>
        </div>
      )}

      {displayLocations.length === 0 ? (
        <div className="rounded-lg border border-border bg-secondary/30 p-6 text-center text-sm text-muted-foreground">
          No connected providers yet. Upload social data or add monitored items to build the map.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {displayLocations.map((location) => (
            <div
              key={location.id}
              className={cn(
                'rounded-lg border p-4 transition-all duration-300',
                riskStyles(location.risk)
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-medium">{location.platform}</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    {location.city}, {location.country}
                  </p>
                </div>

                <div className="flex items-center gap-1 text-xs px-2 py-1 rounded-full bg-background/60 border border-current/20">
                  {location.risk === 'high' ? (
                    <AlertTriangle className="h-3.5 w-3.5" />
                  ) : (
                    <Shield className="h-3.5 w-3.5" />
                  )}
                  <span className="capitalize">{location.risk}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}