'use client'

import type { Department } from '@/lib/types'

type SwipeCardProps = {
  department: Department
}

export function SwipeCard({ department }: SwipeCardProps) {
  const displayUrl = (() => {
    try { return new URL(department.url).hostname } catch { return department.url }
  })()

  return (
    <div className="w-full h-full rounded-3xl overflow-hidden shadow-2xl bg-white flex flex-col">
      {/* iframe — fully interactive, scrollable */}
      <div className="flex-1 overflow-hidden">
        <iframe
          src={department.url}
          className="w-full h-full border-0"
          sandbox="allow-scripts allow-same-origin allow-forms"
          title={department.name || department.url}
        />
      </div>

      {/* Info bar */}
      <div className="shrink-0 p-4 bg-white border-t border-slate-100">
        <p className="font-bold text-slate-800 text-base truncate">
          {department.name || displayUrl}
        </p>
        <p className="text-xs text-slate-400 truncate mt-0.5">{department.url}</p>
      </div>
    </div>
  )
}
