'use client'

import { useState, useRef } from 'react'
import { motion, useMotionValue, useTransform, animate } from 'framer-motion'
import type { Department } from '@/lib/types'

type SwipeCardProps = {
  department: Department
  onSwipe: (id: string, direction: 'left' | 'right') => void
  isTop: boolean
}

const SWIPE_THRESHOLD = 120

export function SwipeCard({ department, onSwipe, isTop }: SwipeCardProps) {
  const x = useMotionValue(0)
  const [isSwiping, setIsSwiping] = useState(false)
  const cardRef = useRef<HTMLDivElement>(null)

  // Rotate card as it drags
  const rotate = useTransform(x, [-300, 300], [-20, 20])

  // Like/Nope opacity based on drag direction
  const likeOpacity = useTransform(x, [0, SWIPE_THRESHOLD], [0, 1])
  const nopeOpacity = useTransform(x, [-SWIPE_THRESHOLD, 0], [1, 0])

  // Background tint
  const bgGreen = useTransform(x, [0, SWIPE_THRESHOLD], ['rgba(34,197,94,0)', 'rgba(34,197,94,0.15)'])
  const bgRed = useTransform(x, [-SWIPE_THRESHOLD, 0], ['rgba(239,68,68,0.15)', 'rgba(239,68,68,0)'])

  function handleDragEnd() {
    const current = x.get()
    if (current > SWIPE_THRESHOLD) {
      triggerSwipe('right')
    } else if (current < -SWIPE_THRESHOLD) {
      triggerSwipe('left')
    } else {
      // Snap back
      animate(x, 0, { type: 'spring', stiffness: 300, damping: 30 })
    }
  }

  function triggerSwipe(direction: 'left' | 'right') {
    if (isSwiping) return
    setIsSwiping(true)
    const flyX = direction === 'right' ? 600 : -600
    animate(x, flyX, {
      type: 'spring',
      stiffness: 200,
      damping: 30,
      onComplete: () => onSwipe(department.id, direction),
    })
  }

  const displayUrl = (() => {
    try { return new URL(department.url).hostname } catch { return department.url }
  })()

  return (
    <motion.div
      ref={cardRef}
      className="absolute inset-0 cursor-grab active:cursor-grabbing select-none"
      style={{ x, rotate }}
      drag={isTop ? 'x' : false}
      dragConstraints={{ left: 0, right: 0 }}
      onDragEnd={handleDragEnd}
      whileTap={{ scale: 1.02 }}
    >
      {/* Colour tint overlay */}
      <motion.div
        className="absolute inset-0 rounded-3xl z-10 pointer-events-none"
        style={{ backgroundColor: bgGreen }}
      />
      <motion.div
        className="absolute inset-0 rounded-3xl z-10 pointer-events-none"
        style={{ backgroundColor: bgRed }}
      />

      {/* LIKE / NOPE labels */}
      <motion.div
        className="absolute top-8 left-6 z-20 rotate-[-20deg] border-4 border-green-500 text-green-500 font-black text-3xl px-3 py-1 rounded-lg pointer-events-none"
        style={{ opacity: likeOpacity }}
      >
        LIKE
      </motion.div>
      <motion.div
        className="absolute top-8 right-6 z-20 rotate-[20deg] border-4 border-red-500 text-red-500 font-black text-3xl px-3 py-1 rounded-lg pointer-events-none"
        style={{ opacity: nopeOpacity }}
      >
        NOPE
      </motion.div>

      {/* Card body */}
      <div className="absolute inset-0 rounded-3xl overflow-hidden shadow-2xl bg-white flex flex-col">
        {/* iframe area */}
        <div className="flex-1 relative">
          <iframe
            src={department.url}
            className="absolute inset-0 w-full h-full border-0 pointer-events-none"
            sandbox="allow-scripts allow-same-origin"
            title={department.name || department.url}
          />
          {/* Transparent overlay to keep drag working over iframe */}
          <div className="absolute inset-0 z-10" />
        </div>

        {/* Info bar */}
        <div className="p-4 bg-white border-t border-slate-100">
          <p className="font-bold text-slate-800 text-lg truncate">
            {department.name || displayUrl}
          </p>
          <p className="text-sm text-slate-400 truncate">{department.url}</p>
        </div>
      </div>
    </motion.div>
  )
}
