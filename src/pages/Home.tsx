
import Navbar from '../components/layout/Navbar'
import StarMap from '../components/map/StarMap'

function Home({ onBeginChallenge }: { onBeginChallenge: () => void }) {
  return (
    <div className="min-h-screen bg-[#080820] text-white">

      <Navbar onBeginChallenge={onBeginChallenge} />

      <main className="h-[calc(100dvh-120px)] p-3 sm:h-[calc(100vh-76px)] sm:p-6">
        <StarMap heightClassName="h-full" />
      </main>

    </div>
  )
}

export default Home
