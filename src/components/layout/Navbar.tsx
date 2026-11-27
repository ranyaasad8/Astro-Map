
import astroMapLogo from '../../assets/astro-map-logo.png'
import { Volume2, VolumeX } from 'lucide-react'
import { getLearningProgress } from '../../lib/learning'

interface NavbarProps {
  onBeginChallenge?: () => void
  challengeMode?: boolean
  soundEffectsEnabled?: boolean
  onToggleSoundEffects?: () => void
}

function Navbar({ onBeginChallenge, challengeMode = false, soundEffectsEnabled = true, onToggleSoundEffects }: NavbarProps) {
  const progress = !challengeMode ? getLearningProgress() : null

  return (
    <nav className="flex items-center gap-6 bg-[#292929] px-6 py-4 text-white">
      <img src={astroMapLogo} alt="Astro Map" className="h-11 w-auto" />
      
      {!challengeMode && (
        <div className="ml-auto flex items-center gap-5">
          <ProgressBar label={`${progress?.learnedConstellations ?? 0}/${progress?.totalConstellations ?? 88} constellations learned`} value={progress?.learnedConstellations ?? 0} total={progress?.totalConstellations ?? 88} />
          <ProgressBar label={`${progress?.completedQuestions ?? 0}/${progress?.availableQuestions ?? 192} questions completed`} value={progress?.completedQuestions ?? 0} total={progress?.availableQuestions ?? 192} />
          <button type="button" onClick={onBeginChallenge} className="app-button shrink-0 rounded-full bg-yellow-200 px-5 py-2 text-black">
            Begin Challenge
          </button>
        </div>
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
    <div className="DMSans-font w-46 text-sm">
      <p className="mb-1 whitespace-nowrap text-white/85">{label}</p>
      <div className="h-2 overflow-hidden rounded-full bg-white/15" aria-label={label} role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={value}>
        <div className="h-full rounded-full bg-teal-300 transition-[width] duration-300" style={{ width: `${percentage}%` }} />
      </div>
    </div>
  )
}

export default Navbar
