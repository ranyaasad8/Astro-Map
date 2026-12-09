import { useEffect, useState } from 'react'
import Home from './pages/Home'
import Challenge from './pages/Challenge'
import Landing from './pages/Landing'

function App() {
  const [page, setPage] = useState<'landing' | 'map' | 'loading' | 'challenge'>('landing')
  const [loadingDestination, setLoadingDestination] = useState<'map' | 'challenge'>('challenge')

  useEffect(() => {
    if (page !== 'loading') return
    const timer = window.setTimeout(() => setPage(loadingDestination), 450)
    return () => window.clearTimeout(timer)
  }, [page, loadingDestination])

  const beginChallenge = () => {
    setLoadingDestination('challenge')
    setPage('loading')
  }

  const returnToMap = () => {
    setLoadingDestination('map')
    setPage('loading')
  }

  const openMap = () => setPage('map')

  if (page === 'loading') {
    return (
      <main className="grid min-h-screen place-items-center bg-[#777] text-center text-white" aria-live="polite">
        <div>
          <div className="app-loading-spinner mx-auto mb-4" aria-hidden="true" />
          <p className="DMSans-font text-lg">Loading...</p>
        </div>
      </main>
    )
  }

  if (page === 'landing') return <Landing onExploreMap={openMap} onBeginChallenge={beginChallenge} />

  return page === 'challenge'
    ? <Challenge onExit={returnToMap} />
    : <Home onBeginChallenge={beginChallenge} onViewLanding={() => setPage('landing')} />
}

export default App
