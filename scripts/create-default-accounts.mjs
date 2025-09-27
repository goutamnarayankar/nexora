import fs from 'fs'
import path from 'path'
import { createClient } from '@supabase/supabase-js'

function parseEnvFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf8')
  const lines = content.split(/\r?\n/)
  const env = {}
  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const idx = trimmed.indexOf('=')
    if (idx === -1) continue
    const key = trimmed.slice(0, idx)
    let val = trimmed.slice(idx + 1)
    // remove surrounding quotes
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1)
    }
    env[key] = val
  }
  return env
}

async function main() {
  const envPath = path.resolve(process.cwd(), 'supabase', '.env.local')
  if (!fs.existsSync(envPath)) {
    console.error('supabase/.env.local not found. Please create it with SUPABASE_SERVICE_ROLE_KEY and NEXT_PUBLIC_SUPABASE_URL.')
    process.exit(1)
  }

  const env = parseEnvFile(envPath)
  const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL || env.SUPABASE_URL || env.VITE_SUPABASE_URL
  const supabaseServiceKey = env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !supabaseServiceKey) {
    console.error('Missing SUPABASE url or service role key in supabase/.env.local')
    process.exit(1)
  }

  const supabase = createClient(supabaseUrl, supabaseServiceKey)

  const accounts = [
    { email: 'admin@nexora.ai', password: 'NexoraAdmin2024!', role: 'admin', full_name: 'NEXORA System Administrator' },
    { email: 'doctor@nexora.ai', password: 'NexoraDoc2024!', role: 'doctor', full_name: 'Dr. Sarah Johnson' },
    { email: 'patient@nexora.ai', password: 'NexoraPat2024!', role: 'patient', full_name: 'John Smith' }
  ]

  for (const acc of accounts) {
    try {
      console.log(`Creating ${acc.role} account: ${acc.email}`)
      const { data, error } = await supabase.auth.admin.createUser({
        email: acc.email,
        password: acc.password,
        email_confirm: true,
        user_metadata: { full_name: acc.full_name, role: acc.role }
      })
      if (error) {
        console.error('Create user error:', error.message || error)
        continue
      }
      const userId = data.user?.id
      if (!userId) {
        console.error('No user id returned for', acc.email)
        continue
      }

      // Update profile row if profiles table exists
      try {
        const updatePayload = { full_name: acc.full_name, role: acc.role }
        if (acc.role === 'patient') {
          // leave assigned_doctor_id empty; app may assign later
        }
        const { error: upErr } = await supabase
          .from('profiles')
          .update(updatePayload)
          .eq('id', userId)

        if (upErr) {
          console.warn('Profile update warning (this may be harmless if profiles table is absent):', upErr.message || upErr)
        } else {
          console.log('Profile updated for', acc.email)
        }
      } catch (uErr) {
        console.warn('Profile update exception:', uErr.message || uErr)
      }

    } catch (err) {
      console.error('Error creating account', acc.email, err.message || err)
    }
  }

  console.log('Done. Accounts attempted. Check Supabase dashboard for created users.')
}

main().catch(err => {
  console.error('Fatal error:', err)
  process.exit(1)
})
