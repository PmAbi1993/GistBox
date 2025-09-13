import { signInWithPassword } from '@/app/actions/auth'

export default function SignInPage({ searchParams }: { searchParams?: { next?: string; error?: string } }) {
  const next = typeof searchParams?.next === 'string' ? searchParams!.next : '/'
  const errorMsg = typeof searchParams?.error === 'string' ? searchParams!.error : ''
  return (
    <div className="max-w-sm mx-auto">
      <h1 className="text-2xl font-semibold mb-6">Sign in</h1>
      <form action={signInWithPassword} className="space-y-4">
        <input type="hidden" name="next" value={next} />
        <div className="space-y-2">
          <label className="text-sm text-neutral-300">Email</label>
          <input type="email" name="email" required className="w-full px-3 py-2 rounded-md bg-black border border-neutral-800 outline-none focus:border-x-blue" />
        </div>
        <div className="space-y-2">
          <label className="text-sm text-neutral-300">Password</label>
          <input type="password" name="password" required className="w-full px-3 py-2 rounded-md bg-black border border-neutral-800 outline-none focus:border-x-blue" />
        </div>
        <button type="submit" className="px-4 py-2 rounded-md bg-white text-black font-medium w-full">Continue</button>
      </form>
      {errorMsg ? <p className="text-sm text-red-500 mt-3">{errorMsg}</p> : null}
      <p className="text-xs text-neutral-500 mt-4">Single-owner v1. Create the user in Supabase auth first.</p>
    </div>
  )
}
