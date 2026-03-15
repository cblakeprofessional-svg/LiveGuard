import { NextResponse } from 'next/server'

const SEARCH_QUERY =
  'newer_than:3650d (welcome OR "verify your email" OR "your account" OR "getting started")'

function extractHeader(
  headers: Array<{ name: string; value: string }>,
  name: string
) {
  return headers.find(
    (header) => header.name.toLowerCase() === name.toLowerCase()
  )?.value ?? ''
}

function cleanSender(sender: string) {
  const emailMatch = sender.match(/<([^>]+)>/)
  return emailMatch?.[1] ?? sender
}

function derivePlatform(sender: string, subject: string) {
  const senderValue = cleanSender(sender).toLowerCase()
  const subjectValue = subject.toLowerCase()

  const candidates = [
    { key: 'google', label: 'Google' },
    { key: 'facebook', label: 'Facebook' },
    { key: 'instagram', label: 'Instagram' },
    { key: 'linkedin', label: 'LinkedIn' },
    { key: 'amazon', label: 'Amazon' },
    { key: 'netflix', label: 'Netflix' },
    { key: 'spotify', label: 'Spotify' },
    { key: 'dropbox', label: 'Dropbox' },
    { key: 'github', label: 'GitHub' },
    { key: 'x.com', label: 'X' },
    { key: 'twitter', label: 'X' },
  ]

  const hit = candidates.find(
    (candidate) =>
      senderValue.includes(candidate.key) || subjectValue.includes(candidate.key)
  )

  if (hit) return hit.label

  const domain = senderValue.split('@')[1] ?? senderValue
  return domain
    .replace(/\..+$/, '')
    .replace(/^[a-z]/, (char) => char.toUpperCase())
}

function deriveRiskScore(platform: string, subject: string) {
  let score = 20
  if (/bank|wallet|pay/i.test(platform)) score += 35
  if (/verify|security|code|otp|alert/i.test(subject)) score += 20
  if (/trial|subscription|receipt/i.test(subject)) score += 10
  return Math.max(0, Math.min(100, score))
}

export async function POST(request: Request) {
  try {
    const { accessToken } = (await request.json()) as { accessToken?: string }

    if (!accessToken) {
      return NextResponse.json({ error: 'Missing Google access token.' }, {
        status: 400,
      })
    }

    const listResponse = await fetch(
      `https://gmail.googleapis.com/gmail/v1/users/me/messages?q=${encodeURIComponent(
        SEARCH_QUERY
      )}&maxResults=50`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        cache: 'no-store',
      }
    )

    if (!listResponse.ok) {
      const errorText = await listResponse.text()
      return NextResponse.json({ error: errorText }, { status: listResponse.status })
    }

    const listData = (await listResponse.json()) as { messages?: Array<{ id: string }> }
    const messages = listData.messages ?? []

    const metadataResponses = await Promise.all(
      messages.map(async (message) => {
        const response = await fetch(
          `https://gmail.googleapis.com/gmail/v1/users/me/messages/${message.id}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=Date&metadataHeaders=Delivered-To`,
          {
            headers: {
              Authorization: `Bearer ${accessToken}`,
            },
            cache: 'no-store',
          }
        )
        if (!response.ok) return null
        return response.json()
      })
    )

    const items = metadataResponses
      .filter(Boolean)
      .map((message: any) => {
        const headers = message.payload?.headers ?? []
        const subject = extractHeader(headers, 'Subject')
        const sender = extractHeader(headers, 'From')
        const deliveredTo = extractHeader(headers, 'Delivered-To')
        const date = extractHeader(headers, 'Date')

        const platform = derivePlatform(sender, subject)
        const riskScore = deriveRiskScore(platform, subject)

        return {
          platform,
          email: deliveredTo || 'unknown@email.local',
          signup_date: date ? new Date(date).toISOString().slice(0, 10) : null,
          risk_score: riskScore,
          status: 'active',
          source: 'gmail',
          metadata: {
            sender,
            subject,
            gmail_id: message.id,
          },
        }
      })

    return NextResponse.json({ items })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown Google Shadow Scan error.'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}