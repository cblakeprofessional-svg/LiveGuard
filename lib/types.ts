export type AccountStatus = 'active' | 'breached' | 'inactive'
export type RiskLevel = 'low' | 'medium' | 'high'
export type BreachSeverity = 'low' | 'medium' | 'high' | 'critical'
export type BreachStatus = 'new' | 'acknowledged' | 'resolved'

export type DeletionStatus =
  | 'pending'
  | 'sent'
  | 'acknowledged'
  | 'completed'
  | 'rejected'

export type SocialSentiment =
  | 'positive'
  | 'neutral'
  | 'negative'
  | 'risky'

export type SocialStatus =
  | 'flagged'
  | 'archived'
  | 'deleted'
  | 'ignored'

export type ChallengeCategory =
  | 'accounts'
  | 'permissions'
  | 'social'
  | 'security'


export interface Account {
  id: string
  user_id: string
  platform: string
  email: string
  signup_date: string | null
  risk_score: number
  status: AccountStatus
  source: string
  metadata: Record<string, unknown>
  created_at: string
  updated_at: string
}

export interface PermissionRecord {
  id: string
  user_id: string
  app_name: string
  permissions: string[]
  risk_level: RiskLevel
  last_accessed: string | null
  icon: string
  source: string
  created_at: string
  updated_at: string
}

export interface SocialPost {
  id: string
  user_id: string
  platform: string
  content: string
  post_date: string
  sentiment: SocialSentiment
  risk_score: number
  status: SocialStatus
  source: string
  raw: Record<string, unknown>
  created_at: string
  updated_at: string
}

export interface Breach {
  id: string
  user_id: string
  source: string
  email: string
  severity: BreachSeverity
  date: string
  data_types: string[]
  status: BreachStatus
  description: string | null
  metadata: Record<string, unknown>
  created_at: string
  updated_at: string
}

export interface MonitoredEmail {
  id: string
  user_id: string
  email: string
  created_at: string
  last_checked_at: string | null
}

export interface Challenge {
  id: string
  user_id: string
  title: string
  description: string
  category: ChallengeCategory
  points: number
  completed: boolean
  completed_at: string | null
  created_at: string
  updated_at: string
}

export interface DeletionRequest {
  id: string
  user_id: string
  company: string
  email: string
  status: DeletionStatus
  template: string | null
  date_sent: string | null
  response_date: string | null
  created_at: string
  updated_at: string
}

export interface DashboardSnapshot {
  accounts: Account[]
  permissions: PermissionRecord[]
  socialPosts: SocialPost[]
  breaches: Breach[]
  challenges: Challenge[]
  deletionRequests: DeletionRequest[]
}