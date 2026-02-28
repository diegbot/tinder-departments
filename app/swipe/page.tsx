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
  apartmentName: string | null
  apartmentUrl: string
}

export default function SwipePage() {
  const [apartments, setApartments] = useState<Department[]>([])
  const [swiped, setSwiped] = useState<Set<string>>(new Set())
  const [match, setMatch] = useState<MatchInfo | null>(null)
  const [loading, setLoading] = useState(true)
  const [userId, setUserId] = useState<string | null>(null)
  const router = useRouter()

  useEffect(() => {
    const supabase = createClient()

    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.push('/login'); return }
      setUserId(user.id)

      const { data: apts } = await supabase
        .from('departments')
        .select('*')
        .order('created_at', { ascending: true })

      const { data: existingSwipes } = await supabase
        .from('swipes')
        .select('department_id')
        .eq('user_id', user.id)

      const swipedIds = new Set((existingSwipes || []).map((s: { department_id: string }) => s.department_id))
      setSwiped(swipedIds)
      setApartments(apts || [])
      setLoading(false)
    }

    load()
  }, [router])

  // Realtime: listen for matches involving this user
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

          const { data: apt } = await supabase
            .from('departments')
            .select('name, url')
            .eq('id', newMatch.department_id)
            .single()

          setMatch({
            apartmentName: apt?.name ?? null,
            apartmentUrl: apt?.url ?? '',
          })
        }
      )
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [userId])

  const handleVote = useCallback(async (id: string, direction: 'left' | 'right') => {
    setSwiped((prev) => new Set(prev).add(id))

    try {
      const result = await recordSwipe(id, direction)
      if (result.matched && result.departmentUrl) {
        setMatch((prev) => prev ?? {
          apartmentName: result.departmentName ?? null,
          apartmentUrl: result.departmentUrl!,
        })
      }
    } catch (err) {
      console.error('Vote error:', err)
    }
  }, [])

  const queue = apartments.filter((a) => !swiped.has(a.id))
  const current = queue[0]

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-slate-400 animate-pulse">Loading apartments…</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-900">
      {/* Top bar */}
      <div className="flex items-center justify-between px-4 pt-4 pb-3 shrink-0">
        <a href="/" className="text-slate-400 text-sm">← Add listing</a>
        <h1 className="text-white font-bold text-lg">🏠 AptMatch</h1>
        <span className="text-slate-400 text-sm">{queue.length} left</span>
      </div>

      {/* Card area */}
      <div className="flex-1 px-4 pb-2 min-h-0">
        {queue.length === 0 ? (
          <div className="h-full flex items-center justify-center">
            <div className="text-center space-y-4">
              <div className="text-6xl">✅</div>
              <p className="text-white font-semibold text-xl">All caught up!</p>
              <p className="text-slate-400 text-sm">No more apartments to review.</p>
              <a href="/">
                <Button variant="outline" className="mt-4">Add a listing</Button>
              </a>
            </div>
          </div>
        ) : (
          <div className="h-full">
            <SwipeCard key={current.id} department={current} />
          </div>
        )}
      </div>

      {/* Action buttons */}
      {queue.length > 0 && (
        <div className="shrink-0 flex justify-center gap-8 py-5">
          <button
            onClick={() => handleVote(current.id, 'left')}
            className="w-16 h-16 rounded-full bg-white shadow-lg flex items-center justify-center text-2xl hover:scale-110 transition-transform active:scale-95"
            aria-label="Pass"
          >
            ✕
          </button>
          <button
            onClick={() => handleVote(current.id, 'right')}
            className="w-16 h-16 rounded-full bg-rose-500 shadow-lg flex items-center justify-center text-2xl hover:scale-110 transition-transform active:scale-95"
            aria-label="Like"
          >
            ♥
          </button>
        </div>
      )}

      <MatchModal
        open={!!match}
        apartmentName={match?.apartmentName ?? null}
        apartmentUrl={match?.apartmentUrl ?? ''}
        onClose={() => setMatch(null)}
      />
    </div>
  )
}
