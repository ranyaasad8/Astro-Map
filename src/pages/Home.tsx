
import Navbar from '../components/layout/Navbar'
import StarMap from '../components/map/StarMap'

function Home({ onBeginChallenge }: { onBeginChallenge: () => void }) {
  return (
    <div className="min-h-screen bg-[#080820] text-white">

      <Navbar onBeginChallenge={onBeginChallenge} />

      <main className="p-6">

        

        <StarMap />

      </main>

    </div>
  )
}

export default Home
