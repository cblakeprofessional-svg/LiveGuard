import { NextResponse } from 'next/server'

function severityFromClasses(classes: string[]) {
  const joined = classes.join(' ').toLowerCase()
  if (/password|credit card|government|passport|national id|bank/i.test(joined)) 
    return 'critical'
  if (/phone|address|date of birth|dob|auth tokens/i.test(joined)) 
    return 'high'
  if (/email|username|ip/i.test(joined)) 
    return 'medium'
  return 'low'
}

export async function POST(request: Request) {
  try {
    const apiKey = process.env.HIBP_API_KEY
    if (!apiKey) {
      return NextResponse.json(
        { error: 'HIBP_API_KEY is not configured. Email breach lookup is optional and paid.' },
        { status: 400 }
      )
    }

    const { emails } = (await request.json()) as { emails?: string[] }
    if (!emails || emails.length === 0) {
      return NextResponse.json(
        { error: 'At least one email is required.' },
        { status: 400 }
      )
    }

    const items: Array<{
      source: string
      email: string
      severity: 'low' | 'medium' | 'high' | 'critical'
      date: string
      data_types: string[]
      status: 'new'
      description: string
      metadata: Record<string, unknown>
    }> = []

    for (const email of emails) {
      const response = await fetch(
        `https://haveibeenpwned.com/api/v3/breachedaccount/${encodeURIComponent(email)}?truncateResponse=false`,
        {
          headers: {
            'hibp-api-key': apiKey,
            'user-agent': 'DigiTrails',
          },
          cache: 'no-store',
        }
      )

      if (response.status === 404) continue

      if (!response.ok) {
        const errorText = await response.text()
        return NextResponse.json({ error: errorText }, { status: response.status })
      }

      const breaches = (await response.json()) as Array<{
        Name: string
        Title: string
        Description: string
        BreachDate: string
        DataClasses: string[]
        LogoPath?: string
        Domain?: string
      }>

      breaches.forEach((breach) => {
        items.push({
          source: breach.Title || breach.Name,
          email,
          severity: severityFromClasses(breach.DataClasses) as 'low' | 'medium' | 'high' | 'critical',
          date: new Date(breach.BreachDate).toISOString(),
          data_types: breach.DataClasses,
          status: 'new',
          description: breach.Description,
          metadata: {
            domain: breach.Domain,
            logo: breach.LogoPath,
          },
        })
      })
    }

    return NextResponse.json({ items })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown HIBP sync error.'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}