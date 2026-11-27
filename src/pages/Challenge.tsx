import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import correctSound from '../../correct.mp3'
import incorrectSound from '../../incorrect.mp3'
import Navbar from '../components/layout/Navbar'
import StarMap, { type MapSettings } from '../components/map/StarMap'
import { createChallenge, recordAnswer, type ChallengeQuestion } from '../lib/learning'
import type { Star } from '../types/astronomy'
import stars from '../data/stars.json'

const defaultMapSettings: MapSettings = {
  constellationLines: true,
  constellationNames: true,
  equator: true,
  ecliptic: true,
  meridian: true,
}

function constellationAnchor(constellationId: string) {
  const candidates = (stars as Star[]).filter((star) => star.constellation === constellationId)
  return candidates.find((star) => star.designation?.includes('Alp'))
    ?? [...candidates].sort((left, right) => left.magnitude - right.magnitude)[0]
}

function Challenge({ onExit }: { onExit: () => void }) {
  const [questions] = useState<ChallengeQuestion[]>(createChallenge)
  const [index, setIndex] = useState(0)
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null)
  const [submitted, setSubmitted] = useState(false)
  const [correct, setCorrect] = useState(false)
  const [score, setScore] = useState(0)
  const [completed, setCompleted] = useState(false)
  const [confirmExit, setConfirmExit] = useState(false)
  const [isExitPanelClosing, setIsExitPanelClosing] = useState(false)
  const [mapSettings, setMapSettings] = useState(defaultMapSettings)
  const [soundEffectsEnabled, setSoundEffectsEnabled] = useState(true)
  const correctAudioRef = useRef<HTMLAudioElement | null>(null)
  const incorrectAudioRef = useRef<HTMLAudioElement | null>(null)
  const question = questions[index]
  const needsMapSelection = question.type === 'star-location' || question.type === 'constellation-location'
  const revealStarId = question.type === 'constellation-location'
    ? constellationAnchor(question.targetId)?.id
    : question.targetId
  const revealOnMap = submitted && !correct
    && (question.type === 'star-location' || question.type === 'constellation-location')
  const feedbackTitle = correct
    ? 'Well done!'
    : question.type === 'star-identification'
      ? `The highlighted star is ${question.targetLabel}.`
      : question.type === 'constellation-recognition'
        ? `Incorrect - That constellation is ${question.targetLabel}.`
        : 'Incorrect - Find it here. '

  useEffect(() => {
    correctAudioRef.current = new Audio(correctSound)
    incorrectAudioRef.current = new Audio(incorrectSound)
    correctAudioRef.current.preload = 'auto'
    incorrectAudioRef.current.preload = 'auto'

    return () => {
      correctAudioRef.current?.pause()
      incorrectAudioRef.current?.pause()
    }
  }, [])

  const submit = () => {
    if (!selectedAnswer) return
    const isCorrect = selectedAnswer === question.targetId || selectedAnswer === question.targetLabel
    setCorrect(isCorrect)
    const feedbackAudio = isCorrect ? correctAudioRef.current : incorrectAudioRef.current
    if (soundEffectsEnabled && feedbackAudio) {
      feedbackAudio.currentTime = 0
      void feedbackAudio.play().catch(() => undefined)
    }
    if (isCorrect) setScore((current) => current + 1)
    setSubmitted(true)
    recordAnswer(question.targetId, isCorrect, question.type)
  }

  const selectStar = (star: Star) => {
    if (!needsMapSelection || submitted) return
    setSelectedAnswer(question.type === 'star-location' ? star.id : star.constellation ?? '')
  }

  const next = () => {
    if (index === questions.length - 1) { setCompleted(true); return }
    setIndex((current) => current + 1)
    setSelectedAnswer(null)
    setSubmitted(false)
  }

  const closeExitPanel = (afterClose?: () => void) => {
    setIsExitPanelClosing(true)
    window.setTimeout(() => {
      setConfirmExit(false)
      setIsExitPanelClosing(false)
      afterClose?.()
    }, 260)
  }

  if (completed) {
    return (
      <div className="min-h-screen bg-[#202020] text-white DMSans-font">
        <Navbar challengeMode soundEffectsEnabled={soundEffectsEnabled} onToggleSoundEffects={() => setSoundEffectsEnabled((enabled) => !enabled)} />
        <main className="grid min-h-[calc(100vh-76px)] place-items-center px-6 text-center">
          <div>
            <div className="mx-auto grid size-56 place-items-center rounded-full" style={{ background: `conic-gradient(#5eead4 ${score * 36}deg, #3a3a3a 0)` }}>
              <div className="grid size-44 place-items-center rounded-full bg-[#202020] text-4xl font-bold">{score}/10</div>
            </div>
            <h1 className="mt-8 text-3xl font-bold DMSans-font ">Lesson complete</h1>
            <button type="button" onClick={onExit} className="app-button mt-8 rounded-full bg-yellow-200 px-8 py-3 text-xl text-black">BACK TO HOME</button>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#202020] text-white">
      <Navbar challengeMode soundEffectsEnabled={soundEffectsEnabled} onToggleSoundEffects={() => setSoundEffectsEnabled((enabled) => !enabled)} />
      <main className="grid h-[calc(100vh-76px)] grid-cols-[minmax(280px,29%)_1fr] overflow-hidden">
        <aside className="relative flex min-h-0 flex-col overflow-hidden bg-[#202020] px-9 py-7">
          <button type="button" aria-label="Exit challenge" onClick={() => { setIsExitPanelClosing(false); setConfirmExit(true) }} className="app-button ml-auto grid size-13 place-items-center bg-white/15 text-white DMSans-font rounded-2xl"><X size={32} /></button>
          <div className="DMSans-font mt-10 rounded-[1.5rem] bg-black/25 px-6 py-12 text-center text-2xl leading-relaxed">
            {question.prompt}
            {question.type === 'constellation-location' && <p className="mt-5 text-sm text-white/55 DMSans-font">Select any star in the constellation to submit. </p>}
          </div>
          {!submitted && question.options && (
            <div className="mt-5 grid gap-2">
              {question.options.map((option) => <button key={option} type="button" onClick={() => setSelectedAnswer(option)} className={`app-button DMSans-font rounded-xl px-4 py-2 text-left ${selectedAnswer === option ? 'bg-teal-200 text-black' : 'bg-white/10'}`}>{option}</button>)}
            </div>
          )}
          {!submitted && <button type="button" disabled={!selectedAnswer} onClick={submit} className="app-button mx-auto my-10 mt-auto w-72 rounded-full bg-yellow-200 px-6 py-3 text-xl text-black disabled:cursor-not-allowed disabled:opacity-40">SUBMIT</button>}
          {submitted && (
            <div className="mt-auto -mx-9 -mb-7 rounded-t-[2rem] bg-[#151515] px-8 py-9 text-center">
              <div className="mx-auto mb-7 h-2 w-18 rounded-full bg-white/50" />
              <p className="text-2xl">{feedbackTitle}</p>
              <p className="mt-2 text-white/55 DMSans-font">{correct ? 'You answered correctly.' : ''}</p>
              <button type="button" onClick={next} className="app-button mt-7 w-72 rounded-full bg-yellow-200 px-6 py-3 text-xl text-black">{index === 9 ? 'FINISH' : 'NEXT'}</button>
            </div>
          )}
          {confirmExit && (
            <div className={`challenge-exit-sheet absolute inset-x-0 bottom-0 rounded-t-[2rem] bg-[#151515] px-8 py-10 text-center ${isExitPanelClosing ? 'is-closing' : ''}`}>
              <div className="mx-auto mb-7 h-2 w-18 rounded-full bg-white/50" />
              <p className="text-2xl DMSans-font font-semibold mt-5 py-7">Are you sure you want to end the session?</p>
              <p className=" text-white/55 DMSans-font ">Your progress in this lesson will be lost.</p>
              <button type="button" onClick={() => closeExitPanel()} className="app-button mt-8 w-72 rounded-full bg-yellow-200 px-6 py-3 text-lg text-black">KEEP GOING</button>
              <button type="button" onClick={() => closeExitPanel(onExit)} className="mt-5 block w-full text-lg Fredokaone-font font-light text-red-400">END SESSION</button>
            </div>
          )}
        </aside>
        
        <section className="relative min-w-0 bg-black p-7 my-0 min-h-0.5">
         
          <div className="relative h-full overflow-hidden rounded-[1.5rem] border-1 border-red-500">
            <StarMap
              key={`${question.id}-${revealOnMap ? 'reveal' : 'question'}`}
              compact
              showControls
              highlightStarId={question.type === 'star-identification' || (revealOnMap && question.type === 'star-location') ? revealStarId : undefined}
              highlightConstellationId={question.type === 'constellation-recognition' || (revealOnMap && question.type === 'constellation-location') ? question.targetId : undefined}
              focusStarId={revealOnMap ? revealStarId : undefined}
              initialSettings={mapSettings}
              onSettingsChange={setMapSettings}
              onStarSelected={selectStar}
            />
            <span aria-hidden="true" className="pointer-events-none absolute left-1/2 top-0 z-10 h-10 w-1 -translate-x-1/2 bg-red-500" />
            <span aria-hidden="true" className="pointer-events-none absolute bottom-0 left-1/2 z-10 h-10 w-1 -translate-x-1/2 bg-red-500" />
            <span aria-hidden="true" className="pointer-events-none absolute left-0 top-1/2 z-10 h-1 w-10 -translate-y-1/2 bg-red-500" />
            <span aria-hidden="true" className="pointer-events-none absolute right-0 top-1/2 z-10 h-1 w-10 -translate-y-1/2 bg-red-500" />
            <span aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 z-10 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)]" />
          </div>
        
        </section>
      </main>
    </div>
  )
}

export default Challenge
