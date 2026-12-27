import { useEffect, useState } from 'react'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
)

type Company = { id: number; name: string; wait_minutes: number }

export default function App() {
  const [companies, setCompanies] = useState<Company[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    supabase
      .from('companies')
      .select('*')
      .order('wait_minutes')
      .then(({ data, error }) => {
        if (error) setError(error.message)
        else setCompanies(data)
      })
  }, [])

  return (
    <main>
      <h1>Career Fair Lines</h1>
      {error && <p>{error}</p>}
      <ul>
        {companies.map((c) => (
          <li key={c.id}>{c.name}: about {c.wait_minutes} min</li>
        ))}
      </ul>
    </main>
  )
}