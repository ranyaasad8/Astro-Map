import { ArrowRight } from 'lucide-react'
import landingChallenge from '../assets/landing-challenge.png'
import landingMap from '../assets/landing-map.png'
import settingsControls from '../assets/settings-controls.png'
import settingsGuides from '../assets/settings-guides.png'
import settingsStars from '../assets/settings-stars.png'
import spaceBackground from '../assets/space-background.png'
import Logo from '../components/layout/Logo'

interface LandingProps {
  onExploreMap: () => void
  onBeginChallenge: () => void
}

function Landing({ onExploreMap, onBeginChallenge }: LandingProps) {
  return (
    <div
      className="landing-page min-h-screen overflow-x-hidden bg-[#080820] text-white"
      style={{ backgroundImage: `linear-gradient(rgb(8 8 32 / 78%), rgb(8 8 32 / 88%)), url(${spaceBackground})`, backgroundAttachment: 'fixed', backgroundSize: 'cover', backgroundPosition: 'center' }}
    >
 

      <main>
        <section className="relative mx-auto max-w-6xl px-5 pb-14 pt-12 text-center sm:px-8 sm:pb-18 sm:pt-20">
          <Logo className="mx-auto mb-4 h-12 sm:h-24" />
         
          <p className="DMSans-font mx-auto mt-6 max-w-6xl text-base leading-relaxed text-white/70 sm:text-lg">
            Astro Map is a Duolingo-style learning platform, but for astronomy. In the Beta version, you are able to memorise 88 constellations and 22 bright stars. This is suitable for any beginner astronomers and people studying for astronomy competitions, or if you are just curious and want to learn the night sky! 
          </p>
          <p className="DMSans-font mx-auto mt-6 max-w-6xl text-base leading-relaxed text-white/70 sm:text-lg">
          Keep in mind that this is only a prototype, and not everything is perfect. Hence if you have any feedback, feel free to submit it <a href="https://forms.gle/FQ2XAL3bGr2Kz4bv7" target="_blank" rel="noreferrer" className="font-bold text-teal-200 underline underline-offset-4 hover:text-teal-100">here</a>!
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <button type="button" onClick={onExploreMap} className="app-button inline-flex items-center justify-center gap-2 rounded-full bg-yellow-200 px-6 py-3 text-black">
              Explore Star Map
            </button>
            <button type="button" onClick={onBeginChallenge} className="DMSans-font rounded-full border border-white/25 px-6 py-3 font-bold text-white transition hover:bg-white/10">
              Start a challenge
            </button>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 pb-10 sm:px-8 sm:pb-14">
          <img src={landingMap}  className="w-full rounded-3xl border-2 border-white/50 shadow-2xl"/>
        </section>

        <section className="mx-auto grid max-w-6xl items-center gap-7 px-5 py-14 sm:px-8 sm:py-18 md:grid-cols-[minmax(0,1.35fr)_minmax(0,0.65fr)]">
          <img src={landingChallenge} className="w-full rounded-3xl border-2 border-white/50 shadow-2xl" />
          <div>
            
            <h2 className="Fredokaone-font mt-3 text-3xl sm:text-4xl">Learning Modes</h2>
            <p className="DMSans-font mt-5 leading-relaxed text-white/70">
              Each lesson has ten questions with the following alternating themes:
            </p>
            <ul className="DMSans-font mt-6 space-y-3 text-white/85">
              <li> ● Star location and recognition</li>
              <li> ● Constellation location and recognition</li>
              <li> ● Recognising neighbouring constellations</li>
              <li> ● Asterism recognition and drawing</li>
            </ul>
          </div>
          <div className="DMSans-font md:col-span-2 mx-auto max-w-3xl text-center text-sm leading-relaxed text-white/70 sm:text-base">
           
            <p className="text-left">The learning algorithm starts with familiar stars and constellations using a popularity ranking, then uses your answers to choose what comes next. Correct answers are reviewed less often as you gain confidence, and mistakes return sooner for extra practice. </p>
          </div>
        </section>

        <section className="bg-white/[0.04] py-14 sm:py-18">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <h2 className="Fredokaone-font mt-3 text-3xl sm:text-4xl">Settings</h2>
            <div className="mt-8 grid gap-8 md:grid-cols-3">
              <div className="DMSans-font text-center">
                <div className="grid aspect-[4/3] place-items-center overflow-hidden rounded-2xl border-2 border-white/50  bg-[#02040a]">
                  <img src={settingsControls} alt="Astro Map controls" className="size-full origin-bottom scale-[1.03] object-cover object-bottom" />
                </div>
                <h3 className="Fredokaone-font mt-4 text-xl">Move around the sphere</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/65">You are able to pan, zoom, and rotate as you wish so the map's orientation is customisable.</p>
              </div>
              <div className="DMSans-font text-center">
                <img src={settingsGuides} alt="Celestial guide lines on the Astro Map" className="aspect-[4/3] w-full rounded-2xl border-2 border-white/50 object-cover" />
                <h3 className="Fredokaone-font mt-4 text-xl">Celestial Lines</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/65">The ecliptic, meridian and equator can also be toggled for more customisation.</p>
              </div>
              <div className="DMSans-font text-center">
                <img src={settingsStars} alt="Selected star on the Astro Map" className="aspect-[4/3] w-full rounded-2xl border-2 border-white/50  object-cover" />
                <h3 className="Fredokaone-font mt-4 text-xl">Constellation Lines</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/65">The constellation lines and names can be toggled too. These are all taken from available datasets which I will link in a future update.</p>
              </div>
            </div>
          </div>
        </section>

     
      </main>
    </div>
  )
}

export default Landing
