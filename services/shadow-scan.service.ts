import { createClient } from '@/lib/supabase/client'

function getBaseUrl() {
  let url =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.NEXT_PUBLIC_VERCEL_URL ||
    (typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000')

  if (!url.startsWith('http')) {
    url = `https://${url}`
  }

  return url.endsWith('/') ? url.slice(0, -1) : url
}

export async function connectGoogleMailbox() {
  const supabase = createClient()

  await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${getBaseUrl()}/auth/callback`,
      scopes: 'openid email profile',
    },
  })
}

export async function connectMicrosoftMailbox() {
  const supabase = createClient()

  await supabase.auth.signInWithOAuth({
    provider: 'azure',
    options: {
      redirectTo: `${getBaseUrl()}/auth/callback`,
      scopes: 'openid email profile offline_access User.Read',
    },
  })
}

export async function runGoogleShadowScan() {
  throw new Error(
    'Google Shadow Scan is temporarily disabled in login-only mode. Re-enable Gmail scopes later when you are ready.'
  )
}

export async function runMicrosoftShadowScan() {
  throw new Error('Microsoft Shadow Scan is not enabled yet.')
}
