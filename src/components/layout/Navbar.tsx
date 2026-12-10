
import { Volume2, VolumeX } from 'lucide-react'
import { getLearningProgress } from '../../lib/learning'
import Logo from './Logo'

interface NavbarProps {
  onBeginChallenge?: () => void
  onViewLanding?: () => void
  challengeMode?: boolean
  soundEffectsEnabled?: boolean
  onToggleSoundEffects?: () => void
}

function Navbar({ onBeginChallenge, onViewLanding, challengeMode = false, soundEffectsEnabled = true, onToggleSoundEffects }: NavbarProps) {
  const progress = !challengeMode ? getLearningProgress() : null

  return (
    <nav className="relative flex flex-wrap items-center gap-3 bg-[#292929] px-3 py-3 text-white sm:gap-6 sm:px-6 sm:py-4">
      <Logo className="h-9 sm:h-11" />
      
      {!challengeMode && (
        <>
          <div className="order-2 ml-auto flex shrink-0 items-center gap-2">
            {onViewLanding && <button type="button" onClick={onViewLanding} className="app-button rounded-full bg-yellow-200 px-4 py-2 text-sm text-black sm:px-5 sm:text-base">About</button>}
            <button type="button" onClick={onBeginChallenge} className="app-button rounded-full bg-yellow-200 px-4 py-2 text-sm text-black sm:px-5 sm:text-base">
              Begin Challenge
            </button>
          </div>
          <div className="order-3 grid w-full grid-cols-2 gap-3 xl:absolute xl:left-1/2 xl:flex xl:w-auto xl:-translate-x-1/2 xl:gap-5">
            <ProgressBar label={`${progress?.learnedConstellations ?? 0}/${progress?.totalConstellations ?? 88} constellations learned`} value={progress?.learnedConstellations ?? 0} total={progress?.totalConstellations ?? 88} />
            <ProgressBar label={`${progress?.learnedStars ?? 0}/${progress?.totalStars ?? 22} stars learned`} value={progress?.learnedStars ?? 0} total={progress?.totalStars ?? 22} />
          </div>
        </>
      )}
      {challengeMode && onToggleSoundEffects && (
        <button
          type="button"
          onClick={onToggleSoundEffects}
          aria-label={soundEffectsEnabled ? 'Disable sound effects' : 'Enable sound effects'}
          title={soundEffectsEnabled ? 'Disable sound effects' : 'Enable sound effects'}
          className="app-button ml-auto grid size-11 place-items-center rounded-xl bg-white/10 text-white"
        >
          {soundEffectsEnabled ? <Volume2 size={22} /> : <VolumeX size={22} />}
        </button>
      )}
    </nav>
  )
}

function ProgressBar({ label, value, total }: { label: string; value: number; total: number }) {
  const percentage = total > 0 ? Math.min(100, (value / total) * 100) : 0
  return (
    <div className="DMSans-font min-w-0 text-[11px] leading-tight sm:w-46 sm:text-sm">
      <p className="mb-1 truncate text-center text-white/85">{label}</p>
      <div className="h-2 overflow-hidden rounded-full bg-white/15" aria-label={label} role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={value}>
        <div className="h-full rounded-full bg-teal-300 transition-[width] duration-300" style={{ width: `${percentage}%` }} />
      </div>
    </div>
  )
}

export default Navbar
