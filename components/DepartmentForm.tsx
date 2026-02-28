'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { submitDepartment } from '@/app/actions'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export function DepartmentForm() {
  const [url, setUrl] = useState('')
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [isPending, startTransition] = useTransition()
  const router = useRouter()

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')

    try {
      new URL(url)
    } catch {
      setError('Please enter a valid URL (e.g. https://airbnb.com/rooms/123)')
      return
    }

    const fd = new FormData()
    fd.set('url', url)
    fd.set('name', name)

    startTransition(async () => {
      try {
        await submitDepartment(fd)
        router.push('/swipe')
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Something went wrong')
      }
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="name">Name or address <span className="text-slate-400 font-normal">(optional)</span></Label>
        <Input
          id="name"
          placeholder="e.g. Cozy studio in Palermo…"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="url">Listing URL</Label>
        <Input
          id="url"
          type="url"
          placeholder="https://airbnb.com/rooms/123"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          required
          autoFocus
        />
      </div>

      {error && <p className="text-sm text-red-500">{error}</p>}

      <Button
        type="submit"
        className="w-full bg-rose-500 hover:bg-rose-600"
        disabled={isPending}
      >
        {isPending ? 'Submitting…' : 'Submit & start browsing →'}
      </Button>
    </form>
  )
}
