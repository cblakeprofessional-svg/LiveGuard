'use client'

import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'

interface PrivacyScoreRingProps {
  score: number
  size?: number
  strokeWidth?: number
  className?: string
}

export function PrivacyScoreRing({
  score,
  size = 200,
  strokeWidth = 12,
  className
}: PrivacyScoreRingProps) {
  const [animatedScore, setAnimatedScore] = useState(0)
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (animatedScore / 100) * circumference

  useEffect(() => {
    const timer = setTimeout(() => {
      setAnimatedScore(score)
    }, 100)
    return () => clearTimeout(timer)
  }, [score])

  const getGradientColors = () => {
    if (score >= 70) return { start: '#00ff88', end: '#00d4ff' }
    if (score >= 40) return { start: '#ffdd00', end: '#ff8800' }
    return { start: '#ff4444', end: '#ff0066' }
  }

  const colors = getGradientColors()

  const getScoreLabel = () => {
    if (score >= 70) return 'Good'
    if (score >= 40) return 'Fair'
    return 'At Risk'
  }

  const getScoreTextColor = () => {
    if (score >= 70) return 'text-neon-green'
    if (score >= 40) return 'text-neon-yellow'
    return 'text-neon-red'
  }

  return (
    <div className={cn('relative flex items-center justify-center', className)}>
      {/* Glow effect behind the ring */}
      <div
        className="absolute rounded-full blur-xl opacity-30"
        style={{
          width: size + 20,
          height: size + 20,
          background: `radial-gradient(circle, ${colors.start} 0%, transparent 70%)`
        }}
      />

      <svg width={size} height={size} className="transform -rotate-90">
        <defs>
          <linearGradient id="scoreGradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={colors.start} />
            <stop offset="100%" stopColor={colors.end} />
          </linearGradient>
          <filter id="glow">
            <feGaussianBlur stdDeviation="3" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Background circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-secondary"
        />

        {/* Progress circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="url(#scoreGradient)"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          filter="url(#glow)"
          className="transition-all duration-1000 ease-out"
        />
      </svg>

      {/* Center content */}
      <div className="absolute flex flex-col items-center justify-center">
        <span className={cn('text-5xl font-bold tabular-nums transition-all duration-500', getScoreTextColor())}>
          {animatedScore}
        </span>
        <span className="text-sm text-muted-foreground mt-1">Privacy Score</span>
        <span className={cn('text-xs font-medium mt-1 px-2 py-0.5 rounded-full', 
          score >= 70 ? 'bg-neon-green/20 text-neon-green' :
          score >= 40 ? 'bg-neon-yellow/20 text-neon-yellow' :
          'bg-neon-red/20 text-neon-red'
        )}>
          {getScoreLabel()}
        </span>
      </div>
    </div>
  )
}
