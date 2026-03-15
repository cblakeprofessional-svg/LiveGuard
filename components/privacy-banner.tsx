'use client'

import { Shield, Lock, Eye, CheckCircle } from 'lucide-react'
import { cn } from '@/lib/utils'

interface PrivacyBannerProps {
  variant?: 'compact' | 'full'
  className?: string
}

export function PrivacyBanner({ variant = 'compact', className }: PrivacyBannerProps) {
  if (variant === 'compact') {
    return (
      <div className={cn(
        'flex items-center gap-2 px-3 py-2 rounded-lg bg-primary/5 border border-primary/20 text-sm',
        className
      )}>
        <Shield className="h-4 w-4 text-primary flex-shrink-0" />
        <p className="text-muted-foreground">
          <span className="font-medium text-foreground">Zero Password Policy:</span>{' '}
          DigiTrails never collects or stores your passwords.
        </p>
      </div>
    )
  }

  return (
    <div className={cn(
      'rounded-xl bg-gradient-to-br from-primary/5 to-primary/10 border border-primary/20 p-6',
      className
    )}>
      <div className="flex items-start gap-4">
        <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
          <Shield className="h-6 w-6 text-primary" />
        </div>
        <div className="flex-1">
          <h3 className="text-lg font-semibold mb-2">Privacy-First Architecture</h3>
          <p className="text-sm text-muted-foreground mb-4">
            DigiTrails never collects or stores your passwords. All integrations use secure 
            authorization and minimal read-only access to protect your privacy.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex items-center gap-2 text-sm">
              <CheckCircle className="h-4 w-4 text-primary" />
              <span>OAuth-based authentication</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <CheckCircle className="h-4 w-4 text-primary" />
              <span>Read-only data access</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <CheckCircle className="h-4 w-4 text-primary" />
              <span>Local AI processing</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <CheckCircle className="h-4 w-4 text-primary" />
              <span>End-to-end encryption</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

interface PrivacyFeatureCardProps {
  icon: React.ReactNode
  title: string
  description: string
  features: string[]
}

export function PrivacyFeatureCard({ icon, title, description, features }: PrivacyFeatureCardProps) {
  return (
    <div className="rounded-lg bg-secondary/50 border border-border p-4">
      <div className="flex items-center gap-3 mb-3">
        <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
          {icon}
        </div>
        <div>
          <h4 className="font-medium">{title}</h4>
          <p className="text-xs text-muted-foreground">{description}</p>
        </div>
      </div>
      <ul className="space-y-1.5">
        {features.map((feature, i) => (
          <li key={i} className="flex items-center gap-2 text-sm text-muted-foreground">
            <CheckCircle className="h-3.5 w-3.5 text-primary flex-shrink-0" />
            {feature}
          </li>
        ))}
      </ul>
    </div>
  )
}
