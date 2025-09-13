"use server"
import { getServerSupabase } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

export async function signInWithPassword(formData: FormData) {
  const email = String(formData.get('email') || '')
  const password = String(formData.get('password') || '')
  const next = String(formData.get('next') || '/')
  const supabase = getServerSupabase()
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) {
    const params = new URLSearchParams({ error: error.message, next })
    redirect(`/auth/sign-in?${params.toString()}`)
  }
  redirect(next || '/')
}

export async function signOut() {
  const supabase = getServerSupabase()
  await supabase.auth.signOut()
  redirect('/')
}
