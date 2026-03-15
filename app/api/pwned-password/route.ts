import { createHash } from 'crypto'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  try {
    const { password } = (await request.json()) as { password?: string }
    if (!password) {
      return NextResponse.json({ error: 'Password is required.' }, { status: 400 })
    }

    const sha1 = createHash('sha1').update(password).digest('hex').toUpperCase()
    const prefix = sha1.slice(0, 5)
    const suffix = sha1.slice(5)

    const response = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`, {
      cache: 'no-store',
      headers: {
        'Add-Padding': 'true',
      },
    })

    if (!response.ok) {
      return NextResponse.json(
        { error: 'Pwned Passwords request failed.' },
        { status: response.status }
      )
    }

    const body = await response.text()
    const lines = body.split(/\r?\n/)
    const match = lines.find((line) => line.startsWith(`${suffix}:`))
    const count = match ? Number(match.split(':')[1] ?? '0') : 0

    return NextResponse.json({ pwned: count > 0, count })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown password check error.'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}