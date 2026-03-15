import { createClient } from '@/lib/supabase/client'
import type { SocialPost, SocialSentiment, SocialStatus } from '@/lib/types'
import { getCurrentUserOrThrow } from '@/services/auth.service'

export function inferPlatformFromUrl(url: string) {
  const value = url.toLowerCase()

  if (value.includes('linkedin.com')) return 'LinkedIn'
  if (value.includes('instagram.com')) return 'Instagram'
  if (value.includes('facebook.com')) return 'Facebook'
  if (value.includes('twitter.com')) return 'Twitter'
  if (value.includes('x.com')) return 'X'
  if (value.includes('tiktok.com')) return 'TikTok'

  return ''
}

function normalizeSocialInput(input: Record<string, unknown>) {
  const content = String(
    input.content ?? input.text ?? input.full_text ?? input.message ?? input.body ?? ''
  ).trim()

  const platform = String(
    input.platform ?? input.source ?? input.network ?? input.service ?? 'Imported'
  ).trim()

  const rawDate = String(
    input.date ?? input.created_at ?? input.timestamp ?? input.post_date ?? new Date().toISOString()
  )

  const postUrl = String(input.postUrl ?? input.url ?? input.link ?? '').trim()

  return {
    content,
    platform,
    post_date: new Date(rawDate).toISOString(),
    postUrl,
    raw: input,
  }
}

export function analyzeSocialContent(content: string): {
  sentiment: SocialSentiment
  riskScore: number
} {
  const lower = content.toLowerCase()

  const riskyKeywords = [
    'drunk',
    'hate',
    'idiot',
    'leak',
    'password',
    'stupid',
    'fired',
    'nude',
    'offensive',
    'racist',
    'sexist',
    'threat',
    'kill',
    'fraud',
  ]

  const negativeKeywords = [
    'angry',
    'upset',
    'annoyed',
    'terrible',
    'awful',
    'embarrassing',
    'fight',
    'insult',
  ]

  const positiveKeywords = ['grateful', 'happy', 'excited', 'proud', 'thankful']

  let riskScore = 10

  riskyKeywords.forEach((word) => {
    if (lower.includes(word)) riskScore += 18
  })

  negativeKeywords.forEach((word) => {
    if (lower.includes(word)) riskScore += 8
  })

  positiveKeywords.forEach((word) => {
    if (lower.includes(word)) riskScore -= 5
  })

  if (lower.length > 280) {
    riskScore += 5
  }

  riskScore = Math.max(0, Math.min(100, riskScore))

  let sentiment: SocialSentiment = 'neutral'

  if (riskScore >= 70) sentiment = 'risky'
  else if (riskScore >= 45) sentiment = 'negative'
  else if (riskScore <= 15) sentiment = 'positive'

  return { sentiment, riskScore }
}

function parseCsvLine(line: string) {
  const values: string[] = []
  let current = ''
  let inQuotes = false

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i]
    const next = line[i + 1]

    if (char === '"' && inQuotes && next === '"') {
      current += '"'
      i += 1
      continue
    }

    if (char === '"') {
      inQuotes = !inQuotes
      continue
    }

    if (char === ',' && !inQuotes) {
      values.push(current.trim())
      current = ''
      continue
    }

    current += char
  }

  values.push(current.trim())
  return values
}

function parseCsv(text: string) {
  const [headerLine, ...rows] = text.split(/\r?\n/).filter(Boolean)
  if (!headerLine) return [] as Record<string, unknown>[]

  const headers = parseCsvLine(headerLine)

  return rows.map((row) => {
    const values = parseCsvLine(row)

    return headers.reduce<Record<string, unknown>>((acc, header, index) => {
      acc[header] = values[index] ?? ''
      return acc
    }, {})
  })
}

export async function addManualSocialPost(
  platform: string,
  content: string,
  postUrl = ''
) {
  const user = await getCurrentUserOrThrow()
  const supabase = createClient()

  const normalizedUrl = postUrl.trim()
  const normalizedContent = content.trim()

  if (!normalizedContent && !normalizedUrl) {
    throw new Error('Paste some post text or a post URL.')
  }

  const resolvedPlatform =
    inferPlatformFromUrl(normalizedUrl) || platform || 'Imported'

  const displayContent =
    normalizedContent || `Linked post submitted for review: ${normalizedUrl}`

  const analysis = normalizedContent
    ? analyzeSocialContent(normalizedContent)
    : { sentiment: 'neutral' as SocialSentiment, riskScore: 22 }

  const { data, error } = await supabase
    .from('social_posts')
    .insert({
      user_id: user.id,
      platform: resolvedPlatform,
      content: displayContent,
      post_date: new Date().toISOString(),
      sentiment: analysis.sentiment,
      risk_score: analysis.riskScore,
      status: 'flagged' as SocialStatus,
      source: normalizedUrl ? 'link' : 'manual',
      raw: {
        source: normalizedUrl ? 'link' : 'manual',
        postUrl: normalizedUrl || null,
      },
    })
    .select('*')
    .single()

  if (error) throw error
  return data as SocialPost
}

export async function importSocialFile(file: File) {
  const text = await file.text()
  let parsed: Record<string, unknown>[] = []

  if (file.name.toLowerCase().endsWith('.json')) {
    const json = JSON.parse(text)
    parsed = Array.isArray(json)
      ? json
      : Array.isArray(json.posts)
        ? json.posts
        : Array.isArray(json.data)
          ? json.data
          : []
  } else if (file.name.toLowerCase().endsWith('.csv')) {
    parsed = parseCsv(text)
  } else {
    throw new Error('Only JSON and CSV exports are supported.')
  }

  const user = await getCurrentUserOrThrow()
  const supabase = createClient()

  const payload = parsed
    .map(normalizeSocialInput)
    .filter((post) => post.content.length > 0 || post.postUrl.length > 0)
    .map((post) => {
      const finalContent =
        post.content || `Linked post submitted for review: ${post.postUrl}`

      const analysis = post.content
        ? analyzeSocialContent(post.content)
        : { sentiment: 'neutral' as SocialSentiment, riskScore: 22 }

      return {
        user_id: user.id,
        platform: inferPlatformFromUrl(post.postUrl) || post.platform,
        content: finalContent,
        post_date: post.post_date,
        sentiment: analysis.sentiment,
        risk_score: analysis.riskScore,
        status: 'flagged' as SocialStatus,
        source: post.postUrl ? 'link' : 'upload',
        raw: {
          ...post.raw,
          postUrl: post.postUrl || null,
        },
      }
    })

  if (payload.length === 0) {
    throw new Error('No usable posts were found in that file.')
  }

  const { data, error } = await supabase
    .from('social_posts')
    .insert(payload)
    .select('*')

  if (error) throw error

  return (data ?? []) as SocialPost[]
}

export async function listSocialPosts() {
  const user = await getCurrentUserOrThrow()
  const supabase = createClient()

  const { data, error } = await supabase
    .from('social_posts')
    .select('*')
    .eq('user_id', user.id)
    .eq('status', 'flagged')
    .order('risk_score', { ascending: false })

  if (error) throw error
  return (data ?? []) as SocialPost[]
}

export async function updateSocialPostStatus(id: string, status: SocialStatus) {
  const supabase = createClient()

  const { error } = await supabase
    .from('social_posts')
    .update({ status })
    .eq('id', id)

  if (error) throw error
}
