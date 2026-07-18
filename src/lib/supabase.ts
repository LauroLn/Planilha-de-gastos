export type FinanceState = unknown

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

const configured = Boolean(supabaseUrl && supabaseAnonKey)
const authHeaders = (token?: string) => ({
  apikey: supabaseAnonKey ?? '',
  Authorization: `Bearer ${token ?? supabaseAnonKey ?? ''}`,
  'Content-Type': 'application/json',
})

export type SessionUser = { id: string; email?: string; user_metadata?: { name?: string } }
export type Session = { access_token: string; user: SessionUser }

const request = async <T>(path: string, options: RequestInit = {}) => {
  if (!configured) throw new Error('Supabase não configurado.')
  const response = await fetch(`${supabaseUrl}${path}`, options)
  if (!response.ok) {
    const payload = await response.json().catch(() => ({})) as { msg?: string; message?: string; error_description?: string }
    throw new Error(payload.error_description ?? payload.msg ?? payload.message ?? 'Não foi possível concluir a operação.')
  }
  return response.json() as Promise<T>
}

// O usuário digita somente "caue" ou "lauro"; o e-mail técnico nunca aparece na interface.
export const loginToEmail = (login: string) => `${login.trim().toLowerCase()}@nova-finance.app`

export const signIn = async (login: string, password: string): Promise<Session> =>
  request<Session>('/auth/v1/token?grant_type=password', {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ email: loginToEmail(login), password }),
  })

export const getFinanceState = async (userId: string, accessToken: string): Promise<FinanceState | null> => {
  const result = await request<Array<{ payload: FinanceState }>>(
    `/rest/v1/finance_states?user_id=eq.${encodeURIComponent(userId)}&select=payload`,
    { headers: authHeaders(accessToken) },
  )
  return result[0]?.payload ?? null
}

export const saveFinanceState = async (userId: string, payload: FinanceState, accessToken: string) => {
  await request('/rest/v1/finance_states?on_conflict=user_id', {
    method: 'POST',
    headers: { ...authHeaders(accessToken), Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({ user_id: userId, payload }),
  })
}

export const isSupabaseConfigured = () => configured
