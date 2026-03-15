'use client'

import { useEffect, useState } from 'react'
import {
  Trophy,
  CheckCircle,
  Zap,
  Shield,
  MessageSquare,
  Lock,
  Target,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Challenge } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { completeChallenge, listChallenges } from '@/services/challenges.service'
import { emitDataChanged, subscribeToDataChanges } from '@/lib/data-events'

interface ChallengesPanelProps {
  compact?: boolean
}

export function ChallengesPanel({ compact = false }: ChallengesPanelProps) {
  const [challenges, setChallenges] = useState<Challenge[]>([])

  async function loadChallenges() {
    try {
      const data = await listChallenges()
      setChallenges(data)
    } catch {
      setChallenges([])
    }
  }

  useEffect(() => {
    void loadChallenges()

    return subscribeToDataChanges(() => {
      void loadChallenges()
    })
  }, [])

  const totalPoints = challenges.reduce((sum, c) => sum + (c.completed ? c.points : 0), 0)
  const maxPoints = challenges.reduce((sum, c) => sum + c.points, 0)
  const completedCount = challenges.filter((c) => c.completed).length

  const getCategoryIcon = (category: Challenge['category']) => {
    switch (category) {
      case 'accounts':
        return <Shield className="h-4 w-4" />
      case 'permissions':
        return <Lock className="h-4 w-4" />
      case 'social':
        return <MessageSquare className="h-4 w-4" />
      default:
        return <Zap className="h-4 w-4" />
    }
  }

  const getCategoryColor = (category: Challenge['category']) => {
    switch (category) {
      case 'accounts':
        return 'text-primary bg-primary/10'
      case 'permissions':
        return 'text-neon-yellow bg-neon-yellow/10'
      case 'social':
        return 'text-neon-purple bg-neon-purple/10'
      default:
        return 'text-neon-green bg-neon-green/10'
    }
  }

  async function handleComplete(id: string) {
    await completeChallenge(id)
    emitDataChanged()
    await loadChallenges()
  }

  const displayChallenges = compact ? challenges.filter((c) => !c.completed).slice(0, 3) : challenges

  if (compact && challenges.length === 0) {
    return (
      <div className="glass-card rounded-xl p-5">
        <div className="flex items-center gap-2 mb-3">
          <Trophy className="h-5 w-5 text-neon-yellow" />
          <h3 className="text-lg font-semibold">Cleanup Challenges</h3>
        </div>

        <div className="rounded-lg border border-border bg-secondary/40 p-4 text-sm text-muted-foreground">
          No challenges available yet.
        </div>
      </div>
    )
  }

  return (
    <div className="glass-card rounded-xl p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Trophy className="h-5 w-5 text-neon-yellow" />
          <h3 className="text-lg font-semibold">Cleanup Challenges</h3>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 text-neon-yellow">
            <Zap className="h-4 w-4" />
            <span className="font-bold">{totalPoints}</span>
            <span className="text-xs text-muted-foreground">/ {maxPoints} pts</span>
          </div>
        </div>
      </div>

      <div className="mb-4">
        <div className="flex items-center justify-between text-xs mb-1">
          <span className="text-muted-foreground">
            {completedCount}/{challenges.length} completed
          </span>
          <span className="text-neon-green">
            {challenges.length ? Math.round((completedCount / challenges.length) * 100) : 0}%
          </span>
        </div>

        <div className="h-2 bg-secondary rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-neon-green to-primary transition-all duration-500"
            style={{ width: `${challenges.length ? (completedCount / challenges.length) * 100 : 0}%` }}
          />
        </div>
      </div>

      {!compact && (
        <div className="mb-4 p-3 rounded-lg bg-secondary/50 border border-border flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Target className="h-5 w-5 text-neon-yellow" />
            <div>
              <p className="text-sm font-medium">Current Streak</p>
              <p className="text-xs text-muted-foreground">Keep completing challenges!</p>
            </div>
          </div>

          <div className="text-2xl font-bold text-neon-yellow">{completedCount} done</div>
        </div>
      )}

      <div className="space-y-2">
        {displayChallenges.map((challenge) => (
          <div
            key={challenge.id}
            className={cn(
              'flex items-center gap-3 p-3 rounded-lg transition-all duration-300',
              challenge.completed
                ? 'bg-neon-green/5 border border-neon-green/20'
                : 'bg-secondary/50 border border-border hover:border-primary/30'
            )}
          >
            <button
              onClick={() => void (!challenge.completed && handleComplete(challenge.id))}
              className={cn(
                'flex-shrink-0 h-6 w-6 rounded-full border-2 flex items-center justify-center transition-all',
                challenge.completed
                  ? 'bg-neon-green border-neon-green'
                  : 'border-muted-foreground hover:border-primary'
              )}
              disabled={challenge.completed}
            >
              {challenge.completed && <CheckCircle className="h-4 w-4 text-background" />}
            </button>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span
                  className={cn(
                    'text-sm font-medium',
                    challenge.completed && 'line-through text-muted-foreground'
                  )}
                >
                  {challenge.title}
                </span>

                <span
                  className={cn(
                    'flex items-center gap-1 text-xs px-2 py-0.5 rounded-full',
                    getCategoryColor(challenge.category)
                  )}
                >
                  {getCategoryIcon(challenge.category)}
                  {challenge.category}
                </span>
              </div>

              <p className="text-xs text-muted-foreground mt-0.5 truncate">
                {challenge.description}
              </p>
            </div>

            <div
              className={cn(
                'flex items-center gap-1 text-sm font-medium flex-shrink-0',
                challenge.completed ? 'text-neon-green' : 'text-neon-yellow'
              )}
            >
              <Zap className="h-3 w-3" />
              +{challenge.points}
            </div>
          </div>
        ))}
      </div>

      {compact && challenges.filter((c) => !c.completed).length > 3 && (
        <div className="mt-4 text-center">
          <Button variant="ghost" className="text-primary hover:text-primary-foreground hover:bg-primary">
            View all challenges
          </Button>
        </div>
      )}
    </div>
  )
}
