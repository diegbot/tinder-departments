'use server'

import { createClient, createServiceClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function submitDepartment(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  const url = formData.get('url') as string
  const name = formData.get('name') as string

  const { error } = await supabase
    .from('departments')
    .insert({ url, name: name || null, submitted_by: user.id })

  if (error) throw new Error(error.message)
  revalidatePath('/swipe')
}

export async function recordSwipe(
  departmentId: string,
  direction: 'left' | 'right'
): Promise<{ matched: boolean; matchId?: string; departmentName?: string; departmentUrl?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')

  // Insert swipe
  const { error: swipeError } = await supabase
    .from('swipes')
    .upsert({ user_id: user.id, department_id: departmentId, direction })

  if (swipeError) throw new Error(swipeError.message)

  // Only check for match on right swipe
  if (direction !== 'right') return { matched: false }

  // Find another user who already swiped right on this department
  const { data: existingSwipes } = await supabase
    .from('swipes')
    .select('user_id')
    .eq('department_id', departmentId)
    .eq('direction', 'right')
    .neq('user_id', user.id)
    .limit(1)

  if (!existingSwipes || existingSwipes.length === 0) return { matched: false }

  const otherUserId = existingSwipes[0].user_id

  // Check if match already exists
  const { data: existingMatch } = await supabase
    .from('matches')
    .select('id')
    .eq('department_id', departmentId)
    .or(`user1_id.eq.${user.id},user2_id.eq.${user.id}`)
    .limit(1)

  if (existingMatch && existingMatch.length > 0) return { matched: false }

  // Get department info
  const { data: dept } = await supabase
    .from('departments')
    .select('name, url')
    .eq('id', departmentId)
    .single()

  // Create match using service role (bypasses RLS insert restriction for users)
  const serviceSupabase = await createServiceClient()
  const { data: match, error: matchError } = await serviceSupabase
    .from('matches')
    .insert({
      department_id: departmentId,
      user1_id: user.id,
      user2_id: otherUserId,
    })
    .select('id')
    .single()

  if (matchError) throw new Error(matchError.message)

  return {
    matched: true,
    matchId: match.id,
    departmentName: dept?.name || null,
    departmentUrl: dept?.url,
  }
}

export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
}
