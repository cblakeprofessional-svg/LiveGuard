import { createClient } from '@/lib/supabase/client'

export async function connectGoogleMailbox() {
  const supabase = createClient()

  await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${window.location.origin}/auth/callback`,
      scopes: 'openid email profile',
    },
  })
}

export async function connectMicrosoftMailbox() {
  const supabase = createClient()

  await supabase.auth.signInWithOAuth({
    provider: 'azure',
    options: {
      redirectTo: `${window.location.origin}/auth/callback`,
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