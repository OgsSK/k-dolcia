// src/lib/drivers/current.ts

import { createClient } from '@/lib/supabase/server'

export async function getCurrentDriver() {
  const supabase = await createClient()

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser()

  console.log(
    '[getCurrentDriver] user:',
    user?.id,
    user?.email,
    'userError:',
    userError?.message
  )
  if (!user) return null

  const { data: driver, error: driverError } = await supabase
    .from('drivers')
    .select(
      'id, store_id, full_name, email, phone, is_active, is_suspended, activated_at'
    )
    .eq('user_id', user.id)
    .eq('is_active', true)
    .eq('is_suspended', false)
    .maybeSingle()

  console.log(
    '[getCurrentDriver] driver:',
    driver,
    'driverError:',
    driverError?.message
  )

  if (!driver) return null
  return { ...driver, user }
}