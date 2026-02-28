import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { DepartmentForm } from '@/components/DepartmentForm'
import { signOut } from '@/app/actions'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export default async function HomePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-rose-50 to-pink-100 p-4">
      <div className="w-full max-w-sm space-y-4">
        <div className="text-center">
          <h1 className="text-3xl font-black text-slate-800">💼 DeptMatch</h1>
          <p className="text-sm text-slate-500 mt-1">{user.email}</p>
        </div>

        <Card className="shadow-xl">
          <CardHeader>
            <CardTitle>Add a department</CardTitle>
            <CardDescription>
              Submit a department URL to add it to the swipe queue
            </CardDescription>
          </CardHeader>
          <CardContent>
            <DepartmentForm />
          </CardContent>
        </Card>

        <Card className="shadow-md">
          <CardContent className="pt-4">
            <a href="/swipe">
              <Button variant="outline" className="w-full">
                Start swiping without submitting →
              </Button>
            </a>
          </CardContent>
        </Card>

        <form action={signOut}>
          <Button variant="ghost" size="sm" className="w-full text-slate-400">
            Sign out
          </Button>
        </form>
      </div>
    </div>
  )
}
