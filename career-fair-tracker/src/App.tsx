import { createContext, type FormEvent, type ReactNode, useContext, useEffect, useState } from 'react'
import { createClient, type Session } from '@supabase/supabase-js'
import { BrowserRouter, Link, Navigate, Route, Routes, useNavigate } from 'react-router-dom'

const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
)

type AuthContextValue = {
  session: Session | null
  loading: boolean
  error: string
}

const AuthContext = createContext<AuthContextValue | null>(null)

function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let hasReceivedAuthEvent = false
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      hasReceivedAuthEvent = true
      setSession(nextSession)
      setLoading(false)
    })

    supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (hasReceivedAuthEvent) return
      if (sessionError) setError(sessionError.message)
      else setSession(data.session)
      setLoading(false)
    })

    return () => subscription.unsubscribe()
  }, [])

  return (
    <AuthContext.Provider value={{ session, loading, error }}>
      {children}
    </AuthContext.Provider>
  )
}

function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}

function AuthPage({ mode }: { mode: 'sign-in' | 'sign-up' }) {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setMessage('')
    setSubmitting(true)

    try {
      if (mode === 'sign-in') {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
        })
        if (signInError) throw signInError
        navigate('/fairs', { replace: true })
      } else {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}/fairs` },
        })
        if (signUpError) throw signUpError

        if (data.session) navigate('/fairs', { replace: true })
        else setMessage('Account created. Check your email to confirm your account, then sign in.')
      }
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Authentication failed.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main>
      <h1>{mode === 'sign-in' ? 'Sign in' : 'Create an account'}</h1>
      <form onSubmit={handleSubmit}>
        <label>
          Email
          <input
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>
        <label>
          Password
          <input
            type="password"
            autoComplete={mode === 'sign-in' ? 'current-password' : 'new-password'}
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </label>
        <button type="submit" disabled={submitting}>
          {submitting ? 'Please wait...' : mode === 'sign-in' ? 'Sign in' : 'Sign up'}
        </button>
      </form>
      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
      {mode === 'sign-in' ? (
        <p>
          Need an account? <Link to="/sign-up">Sign up</Link>
        </p>
      ) : (
        <p>
          Already have an account? <Link to="/sign-in">Sign in</Link>
        </p>
      )}
    </main>
  )
}

function CareerFairsPage() {
  const [error, setError] = useState('')

  async function handleSignOut() {
    try {
      const { error: signOutError } = await supabase.auth.signOut()
      if (signOutError) setError(signOutError.message)
    } catch (signOutError) {
      setError(signOutError instanceof Error ? signOutError.message : 'Sign out failed.')
    }
  }

  return (
    <main>
      <h1>Recent career fairs</h1>
      <p>Career fair records are not configured yet.</p>
      {error && <p role="alert">{error}</p>}
      <button type="button" onClick={handleSignOut}>
        Sign out
      </button>
    </main>
  )
}

function AppRoutes() {
  const { session, loading, error } = useAuth()

  if (loading) return <main><p>Loading account...</p></main>
  if (error) return <main><p role="alert">{error}</p></main>

  return (
    <Routes>
      <Route
        path="/sign-in"
        element={session ? <Navigate to="/fairs" replace /> : <AuthPage mode="sign-in" />}
      />
      <Route
        path="/sign-up"
        element={session ? <Navigate to="/fairs" replace /> : <AuthPage mode="sign-up" />}
      />
      <Route
        path="/fairs"
        element={session ? <CareerFairsPage /> : <Navigate to="/sign-in" replace />}
      />
      <Route
        path="*"
        element={<Navigate to={session ? '/fairs' : '/sign-in'} replace />}
      />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  )
}
