'use server';
import {redirect} from 'next/navigation';
import {z} from 'zod';
import {db} from '@/lib/supabase/server';
const schema=z.object({email:z.email().max(254),password:z.string().min(1).max(256)});
export async function signIn(form:FormData){
  if(!process.env.NEXT_PUBLIC_SUPABASE_URL||!process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) redirect('/login?state=setup');
  const input=schema.safeParse({email:form.get('email'),password:form.get('password')});
  if(!input.success) redirect('/login?state=invalid');
  const client=await db(); const {error}=await client.auth.signInWithPassword(input.data);
  if(error) redirect('/login?state=invalid');
  redirect('/workspace');
}
export async function signOut(){const client=await db();const {error}=await client.auth.signOut();if(error) throw new Error('Sign-out failed. Please try again.');redirect('/login');}
