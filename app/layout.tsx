import './globals.css'
import type { Metadata } from 'next'
import { Inter, JetBrains_Mono } from 'next/font/google'
import { getServerSupabase } from '@/lib/supabase/server'
import { signOut } from './actions/auth'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })
const jetbrains = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono' })

export const metadata: Metadata = {
  title: 'Gist X — Your personal gist space',
  description: 'Markdown-first gists, powered by Supabase. Minimal X aesthetic.'
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const supabase = getServerSupabase()
  const { data } = await supabase.auth.getUser()
  const user = data.user
  return (
    <html lang="en" className="dark">
      <body className={`${inter.variable} ${jetbrains.variable} font-sans bg-background text-foreground`}>        
        <div className="min-h-screen x-grid">
          <header className="sticky top-0 z-20 border-b border-neutral-900/80 bg-black/60 backdrop-blur">
            <div className="mx-auto max-w-6xl px-4 py-4 flex items-center justify-between">
              <a href="/" className="flex items-center gap-3">
                <div className="size-7 grid place-items-center rounded-sm bg-white text-black font-bold">X</div>
                <span className="text-lg tracking-tight font-semibold">Gist X</span>
              </a>
              <nav className="flex items-center gap-2">
                {user ? (
                  <>
                    <a href="/new" className="px-3 py-1.5 rounded-md bg-white text-black text-sm font-medium hover:opacity-90">New</a>
                    <form action={signOut}>
                      <button className="px-3 py-1.5 rounded-md border border-neutral-800 text-sm hover:bg-neutral-900" type="submit">Sign out</button>
                    </form>
                  </>
                ) : (
                  <a href="/auth/sign-in" className="px-3 py-1.5 rounded-md border border-neutral-800 text-sm hover:bg-neutral-900">Sign in</a>
                )}
                <a href="https://supabase.com" target="_blank" className="px-3 py-1.5 rounded-md border border-neutral-800 text-sm hover:bg-neutral-900">Supabase</a>
              </nav>
            </div>
          </header>
          <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
        </div>
      </body>
    </html>
  )
}
