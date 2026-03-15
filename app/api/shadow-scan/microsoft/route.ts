import { NextResponse } from 'next/server'

const KEYWORDS = ['welcome', 'verify', 'account', 'getting started', 'security']

function derivePlatform(fromAddress: string, subject: string) {
  const value = `${fromAddress} ${subject}`.toLowerCase()
  const candidates = [
    { key: 'microsoft', label: 'Microsoft' },
    { key: 'linkedin', label: 'LinkedIn' },
    { key: 'amazon', label: 'Amazon' },
    { key: 'github', label: 'GitHub' },
    { key: 'spotify', label: 'Spotify' },
    { key: 'dropbox', label: 'Dropbox' },
  ]

  const hit = candidates.find((candidate) => value.includes(candidate.key))
  if (hit) return hit.label

  const domain = fromAddress.split('@')[1] ?? fromAddress
  return domain.replace(/\..+$/, '').replace(/^[a-z]/, (char) => char.toUpperCase())
}

export async function POST(request: Request) {
  try {
    const { accessToken } = (await request.json()) as { accessToken?: string }
    if (!accessToken) {
      return NextResponse.json({ error: 'Missing Microsoft access token.' }, { status: 400 })
    }

    const response = await fetch(
      'https://graph.microsoft.com/v1.0/me/messages?$top=100&$select=subject,from,receivedDateTime,webLink',
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        cache: 'no-store',
      }
    )

    if (!response.ok) {
      const errorText = await response.text()
      return NextResponse.json({ error: errorText }, { status: response.status })
    }

    const payload = (await response.json()) as {
      value?: Array<{
        subject?: string
        receivedDateTime?: string
        webLink?: string
        from?: { emailAddress?: { address?: string } }
      }>
    }

    const items = (payload.value ?? [])
      .filter((message) => {
        const subject = (message.subject ?? '').toLowerCase()
        return KEYWORDS.some((keyword) => subject.includes(keyword))
      })
      .map((message) => {
        const subject = message.subject ?? ''
        const sender = message.from?.emailAddress?.address ?? 'unknown@email.local'
        const platform = derivePlatform(sender, subject)
        const riskScore = /security|verify|account/i.test(subject) ? 45 : 25

        return {
          platform,
          email: sender,
          signup_date: message.receivedDateTime
            ? new Date(message.receivedDateTime).toISOString().slice(0, 10)
            : null,
          risk_score: riskScore,
          status: 'active',
          source: 'outlook',
          metadata: {
            sender,
            subject,
            webLink: message.webLink,
          },
        }
      })

    return NextResponse.json({ items })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown Microsoft Shadow Scan error.'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}