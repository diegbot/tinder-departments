'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { recordSwipe } from '@/app/actions'
import { SwipeCard } from '@/components/SwipeCard'
import { MatchModal } from '@/components/MatchModal'
import type { Department, Match } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { useRouter } from 'next/navigation'

type MatchInfo = {
  departmentName: string | null
  departmentUrl: string
}

export default function SwipePage() {
  const [departments, setDepartments] = useState<Department[]>([])
  const [swiped, setSwiped] = useState<Set<string>>(new Set())
  const [match, setMatch] = useState<MatchInfo | null>(null)
  const [loading, setLoading] = useState(true)
  const [userId, setUserId] = useState<string | null>(null)
  const router = useRouter()

  // Load departments and user
  useEffect(() => {
    const supabase = createClient()

    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.push('/login'); return }
      setUserId(user.id)

      // Get all departments
      const { data: depts } = await supabase
        .from('departments')
        .select('*')
        .order('created_at', { ascending: true })

      // Get this user's existing swipes
      const { data: existingSwipes } = await supabase
        .from('swipes')
        .select('department_id')
        .eq('user_id', user.id)

      const swipedIds = new Set((existingSwipes || []).map((s: { department_id: string }) => s.department_id))
      setSwiped(swipedIds)
      setDepartments(depts || [])
      setLoading(false)
    }

    load()
  }, [router])

  // Realtime: listen for new matches involving this user
  useEffect(() => {
    if (!userId) return
    const supabase = createClient()

    const channel = supabase
      .channel('matches')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'matches' },
        async (payload) => {
          const newMatch = payload.new as Match
          if (newMatch.user1_id !== userId && newMatch.user2_id !== userId) return

          // Fetch department info
          const { data: dept } = await supabase
            .from('departments')
            .select('name, url')
            .eq('id', newMatch.department_id)
            .single()

          setMatch({
            departmentName: dept?.name ?? null,
            departmentUrl: dept?.url ?? '',
          })
        }
      )
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [userId])

  const handleSwipe = useCallback(async (id: string, direction: 'left' | 'right') => {
    setSwiped((prev) => new Set(prev).add(id))

    try {
      const result = await recordSwipe(id, direction)
      if (result.matched && result.departmentUrl) {
        // Optimistic match show (Realtime may also fire, dedupe via state check)
        setMatch((prev) => prev ?? {
          departmentName: result.departmentName ?? null,
          departmentUrl: result.departmentUrl!,
        })
      }
    } catch (err) {
      console.error('Swipe error:', err)
    }
  }, [])

  const queue = departments.filter((d) => !swiped.has(d.id))

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-slate-400 animate-pulse">Loading departments…</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-900">
      {/* Top bar */}
      <div className="flex items-center justify-between px-4 pt-safe pt-4 pb-3">
        <a href="/" className="text-slate-400 text-sm">← Add dept</a>
        <h1 className="text-white font-bold text-lg">💼 DeptMatch</h1>
        <span className="text-slate-400 text-sm">{queue.length} left</span>
      </div>

      {/* Card stack */}
      <div className="flex-1 flex items-center justify-center px-4 pb-4">
        {queue.length === 0 ? (
          <div className="text-center space-y-4">
            <div className="text-6xl">✅</div>
            <p className="text-white font-semibold text-xl">All caught up!</p>
            <p className="text-slate-400 text-sm">No more departments to review.</p>
            <a href="/">
              <Button variant="outline" className="mt-4">Add a department</Button>
            </a>
          </div>
        ) : (
          <div className="relative w-full max-w-sm" style={{ height: '70vh' }}>
            {/* Render bottom 2 cards as stack preview */}
            {queue.slice(0, 3).reverse().map((dept, i) => (
              <SwipeCard
                key={dept.id}
                department={dept}
                onSwipe={handleSwipe}
                isTop={i === queue.slice(0, 3).length - 1}
              />
            ))}
          </div>
        )}
      </div>

      {/* Action buttons */}
      {queue.length > 0 && (
        <div className="flex justify-center gap-8 pb-safe pb-8">
          <button
            onClick={() => handleSwipe(queue[0].id, 'left')}
            className="w-16 h-16 rounded-full bg-white shadow-lg flex items-center justify-center text-2xl hover:scale-110 transition-transform active:scale-95"
            aria-label="Nope"
          >
            ✕
          </button>
          <button
            onClick={() => handleSwipe(queue[0].id, 'right')}
            className="w-16 h-16 rounded-full bg-rose-500 shadow-lg flex items-center justify-center text-2xl hover:scale-110 transition-transform active:scale-95"
            aria-label="Like"
          >
            ♥
          </button>
        </div>
      )}

      {/* Match modal */}
      <MatchModal
        open={!!match}
        departmentName={match?.departmentName ?? null}
        departmentUrl={match?.departmentUrl ?? ''}
        onClose={() => setMatch(null)}
      />
    </div>
  )
}
