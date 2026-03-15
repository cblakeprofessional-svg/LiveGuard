'use client'

import { Shield, AlertTriangle, Lock, TrendingUp } from 'lucide-react'
import { cn } from '@/lib/utils'

interface SummaryCardProps {
  title: string
  value: string | number
  icon: React.ReactNode
  trend?: { value: number; isPositive: boolean }
  variant?: 'default' | 'danger' | 'warning' | 'success'
}

function SummaryCard({ title, value, icon, trend, variant = 'default' }: SummaryCardProps) {
  const variantStyles = {
    default: 'border-border hover:border-primary/50',
    danger: 'border-neon-red/30 hover:border-neon-red/60',
    warning: 'border-neon-yellow/30 hover:border-neon-yellow/60',
    success: 'border-neon-green/30 hover:border-neon-green/60'
  }

  const iconStyles = {
    default: 'text-primary bg-primary/10',
    danger: 'text-neon-red bg-neon-red/10',
    warning: 'text-neon-yellow bg-neon-yellow/10',
    success: 'text-neon-green bg-neon-green/10'
  }

  return (
    <div className={cn(
      'glass-card rounded-xl p-5 transition-all duration-300 hover:neon-glow-sm',
      variantStyles[variant]
    )}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-muted-foreground">{title}</p>
          <p className="text-3xl font-bold mt-1 tabular-nums">{value}</p>
          {trend && (
            <div className={cn(
              'flex items-center gap-1 mt-2 text-xs',
              trend.isPositive ? 'text-neon-green' : 'text-neon-red'
            )}>
              <TrendingUp className={cn('h-3 w-3', !trend.isPositive && 'rotate-180')} />
              <span>{trend.isPositive ? '+' : ''}{trend.value}% this week</span>
            </div>
          )}
        </div>
        <div className={cn('p-3 rounded-lg', iconStyles[variant])}>
          {icon}
        </div>
      </div>
    </div>
  )
}

interface SummaryCardsProps {
  totalAccounts: number
  activeBreaches: number
  riskyPermissions: number
  privacyScore: number
}

export function SummaryCards({ totalAccounts, activeBreaches, riskyPermissions, privacyScore }: SummaryCardsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <SummaryCard
        title="Total Accounts"
        value={totalAccounts}
        icon={<Shield className="h-5 w-5" />}
        trend={{ value: 12, isPositive: false }}
        variant="default"
      />
      <SummaryCard
        title="Active Breaches"
        value={activeBreaches}
        icon={<AlertTriangle className="h-5 w-5" />}
        variant={activeBreaches > 0 ? 'danger' : 'success'}
      />
      <SummaryCard
        title="Risky Permissions"
        value={riskyPermissions}
        icon={<Lock className="h-5 w-5" />}
        variant={riskyPermissions > 2 ? 'warning' : 'success'}
      />
      <SummaryCard
        title="Privacy Score"
        value={`${privacyScore}/100`}
        icon={<TrendingUp className="h-5 w-5" />}
        trend={{ value: 5, isPositive: true }}
        variant={privacyScore >= 70 ? 'success' : privacyScore >= 40 ? 'warning' : 'danger'}
      />
    </div>
  )
}
