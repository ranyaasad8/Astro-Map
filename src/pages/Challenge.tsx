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
  const [selectedAnswers, setSelectedAnswers] = useState<string[]>([])
  const [submitted, setSubmitted] = useState(false)
  const [correct, setCorrect] = useState(false)
  const [score, setScore] = useState(0)
  const [completed, setCompleted] = useState(false)
  const [confirmExit, setConfirmExit] = useState(false)
  const [isExitPanelClosing, setIsExitPanelClosing] = useState(false)
  const [mapSettings, setMapSettings] = useState(defaultMapSettings)
  const [soundEffectsEnabled, setSoundEffectsEnabled] = useState(true)
  const [drawnAsterismStarIds, setDrawnAsterismStarIds] = useState<string[]>([])
  const correctAudioRef = useRef<HTMLAudioElement | null>(null)
  const incorrectAudioRef = useRef<HTMLAudioElement | null>(null)
  const question = questions[index]
  const isAsterismDrawing = question.type === 'asterism-drawing'
  const isNeighbourQuestion = question.type === 'constellation-neighbours'
  const mobileChallengeRows = isNeighbourQuestion
    ? 'grid-rows-[minmax(0,38%)_minmax(0,62%)] sm:grid-rows-[minmax(0,44%)_minmax(0,56%)]'
    : 'grid-rows-[minmax(0,42%)_minmax(0,58%)] sm:grid-rows-[minmax(0,48%)_minmax(0,52%)]'
  const needsMapSelection = question.type === 'star-location' || question.type === 'constellation-location' || isAsterismDrawing
  const revealStarId = question.type === 'constellation-location'
    ? constellationAnchor(question.targetId)?.id
    : question.asterismStarIds?.[0] ?? question.targetId
  const revealOnMap = submitted && !correct
    && (question.type === 'star-location' || question.type === 'constellation-location' || isAsterismDrawing)
  const neighbourFocusStarId = question.focusConstellationId ? constellationAnchor(question.focusConstellationId)?.id : undefined
  const highlightedFocusStarId = question.type === 'star-identification'
    ? question.targetId
    : question.type === 'constellation-recognition'
      ? constellationAnchor(question.targetId)?.id
      : undefined
  const mapFocusStarId = question.type === 'constellation-neighbours'
    ? neighbourFocusStarId
    : question.type === 'asterism-recognition' || isAsterismDrawing
      ? question.asterismStarIds?.[0]
      : highlightedFocusStarId ?? (revealOnMap ? revealStarId : undefined)
  const feedbackTitle = correct
    ? 'Well done!'
    : question.type === 'star-identification'
      ? `The highlighted star is ${question.targetLabel}.`
      : question.type === 'constellation-recognition'
        ? `Incorrect - That constellation is ${question.targetLabel}.`
        : question.type === 'constellation-neighbours'
          ? `The neighbouring constellations are ${question.neighbourNames?.join(', ')}.`
          : question.type === 'asterism-recognition'
            ? `That asterism is ${question.targetLabel}.`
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
    if (!selectedAnswer && !isAsterismDrawing && !isNeighbourQuestion) return
    if (isAsterismDrawing && drawnAsterismStarIds.length === 0) return
    if (isNeighbourQuestion && selectedAnswers.length === 0) return
    const isCorrect = isAsterismDrawing
      ? drawnAsterismStarIds.length === (question.asterismStarIds?.length ?? 0)
        && question.asterismStarIds?.every((id) => drawnAsterismStarIds.includes(id)) === true
      : isNeighbourQuestion
        ? selectedAnswers.length === question.neighbourNames?.length
          && question.neighbourNames?.every((name) => selectedAnswers.includes(name)) === true
      : selectedAnswer === question.targetId || selectedAnswer === question.targetLabel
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
    if (isAsterismDrawing) {
      setDrawnAsterismStarIds((current) => current.includes(star.id)
        ? current.filter((id) => id !== star.id)
        : [...current, star.id])
      return
    }
    setSelectedAnswer(question.type === 'star-location' ? star.id : star.constellation ?? '')
  }

  const next = () => {
    if (index === questions.length - 1) { setCompleted(true); return }
    setIndex((current) => current + 1)
    setSelectedAnswer(null)
    setSelectedAnswers([])
    setDrawnAsterismStarIds([])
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
        <main className="grid min-h-[calc(100dvh-60px)] place-items-center px-4 text-center sm:min-h-[calc(100vh-76px)] sm:px-6">
          <div>
            <div className="mx-auto grid size-44 place-items-center rounded-full sm:size-56" style={{ background: `conic-gradient(#5eead4 ${score * 36}deg, #3a3a3a 0)` }}>
              <div className="grid size-34 place-items-center rounded-full bg-[#202020] text-3xl font-bold sm:size-44 sm:text-4xl">{score}/10</div>
            </div>
            <h1 className="mt-6 text-2xl font-bold DMSans-font sm:mt-8 sm:text-3xl">Lesson complete</h1>
            <button type="button" onClick={onExit} className="app-button mt-6 rounded-full bg-yellow-200 px-8 py-3 text-lg text-black sm:mt-8 sm:text-xl">BACK TO HOME</button>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="h-[100dvh] overflow-hidden bg-[#202020] text-white">
      <Navbar challengeMode soundEffectsEnabled={soundEffectsEnabled} onToggleSoundEffects={() => setSoundEffectsEnabled((enabled) => !enabled)} />
      <main className={`grid h-[calc(100dvh-68px)] grid-cols-1 ${mobileChallengeRows} overflow-hidden md:h-[calc(100vh-76px)] md:grid-cols-[minmax(280px,29%)_1fr] md:grid-rows-1`}>
        <aside className="relative order-2 flex min-h-0 flex-col overflow-hidden bg-[#202020] px-3 py-2 sm:px-4 sm:py-3 md:order-1 md:px-9 md:py-7">
          <button type="button" aria-label="Exit challenge" onClick={() => { setIsExitPanelClosing(false); setConfirmExit(true) }} className="app-button ml-auto grid size-9 place-items-center rounded-xl bg-white/15 text-white DMSans-font sm:size-11 md:size-13 md:rounded-2xl"><X size={24} className="md:size-7" /></button>
          <div className="DMSans-font mt-2 rounded-[1.5rem] bg-black/25 px-3 py-2 text-center text-base leading-snug sm:mt-3 sm:px-4 sm:py-4 sm:text-lg md:mt-10 md:px-6 md:py-12 md:text-2xl">
            {question.prompt}
            {question.type === 'constellation-location' && <p className="mt-1 text-[10px] text-white/55 DMSans-font sm:mt-2 sm:text-xs md:mt-5 md:text-sm">Select any star in the constellation to submit.</p>}
            {isNeighbourQuestion && <p className="mt-1 text-[10px] text-white/55 DMSans-font sm:mt-2 sm:text-xs md:mt-5 md:text-sm">Select every constellation that neighbours it.</p>}
            {isAsterismDrawing && <p className="mt-1 text-[10px] text-white/55 DMSans-font sm:mt-2 sm:text-xs md:mt-5 md:text-sm">Select every star in the pattern, then submit.</p>}
          </div>
          {!submitted && question.options && (
            <div className="mt-2 grid grid-cols-2 gap-1 sm:mt-3 sm:gap-2 md:mt-5 md:grid-cols-1">
              {question.options.map((option) => {
                const selected = isNeighbourQuestion ? selectedAnswers.includes(option) : selectedAnswer === option
                return <button key={option} type="button" aria-pressed={selected} onClick={() => {
                  if (isNeighbourQuestion) {
                    setSelectedAnswers((answers) => answers.includes(option) ? answers.filter((answer) => answer !== option) : [...answers, option])
                    return
                  }
                  setSelectedAnswer(option)
                }} className={`app-button DMSans-font rounded-xl px-2 py-1.5 text-left text-xs leading-tight sm:px-3 sm:py-2 sm:text-sm md:px-4 md:text-base ${selected ? 'bg-teal-200 text-black' : 'bg-white/10'}`}>{option}</button>
              })}
            </div>
          )}
          {!submitted && <button type="button" disabled={isAsterismDrawing ? drawnAsterismStarIds.length === 0 : isNeighbourQuestion ? selectedAnswers.length === 0 : !selectedAnswer} onClick={submit} className={`app-button mx-auto mt-auto w-full max-w-64 rounded-full bg-yellow-200 px-4 py-1.5 text-base text-black disabled:cursor-not-allowed disabled:opacity-40 sm:max-w-72 sm:px-6 sm:py-2 sm:text-lg md:max-w-72 md:py-3 md:text-xl ${isNeighbourQuestion ? 'mb-1 md:mb-10' : 'mb-1 md:my-10'}`}>SUBMIT</button>}
          {submitted && (
            <div className="mt-auto -mx-4 -mb-3 rounded-t-[2rem] bg-[#151515] px-4 py-4 text-center md:-mx-9 md:-mb-7 md:px-8 md:py-9">
              <div className="mx-auto mb-3 h-2 w-18 rounded-full bg-white/50 md:mb-7" />
              <p className="text-lg md:text-2xl">{feedbackTitle}</p>
              <p className="mt-2 text-white/55 DMSans-font">{correct ? 'You answered correctly.' : ''}</p>
              <button type="button" onClick={next} className="app-button mt-4 w-full max-w-72 rounded-full bg-yellow-200 px-6 py-2 text-lg text-black md:mt-7 md:py-3 md:text-xl">{index === 9 ? 'FINISH' : 'NEXT'}</button>
            </div>
          )}
          {confirmExit && (
            <div className={`challenge-exit-sheet absolute inset-x-0 bottom-0 rounded-t-[2rem] bg-[#151515] px-4 py-5 text-center md:px-8 md:py-10 ${isExitPanelClosing ? 'is-closing' : ''}`}>
              <div className="mx-auto mb-3 h-2 w-18 rounded-full bg-white/50 md:mb-7" />
              <p className="mt-2 py-3 text-lg DMSans-font font-semibold md:mt-5 md:py-7 md:text-2xl">Are you sure you want to end the session?</p>
              <p className=" text-white/55 DMSans-font ">Your progress in this lesson will be lost.</p>
              <button type="button" onClick={() => closeExitPanel()} className="app-button mt-5 w-full max-w-72 rounded-full bg-yellow-200 px-6 py-2 text-base text-black md:mt-8 md:py-3 md:text-lg">KEEP GOING</button>
              <button type="button" onClick={() => closeExitPanel(onExit)} className="mt-3 block w-full text-base Fredokaone-font font-light text-red-400 md:mt-5 md:text-lg">END SESSION</button>
            </div>
          )}
        </aside>
        
        <section className="relative order-1 min-w-0 bg-black p-2 sm:p-3 md:order-2 md:p-7">
         
          <div className="relative h-full overflow-hidden rounded-[1.5rem] border-1 border-red-500">
            <StarMap
              key={`${question.id}-${submitted ? 'answered' : 'question'}`}
              compact
              showControls
              highlightStarId={question.type === 'star-identification' || (revealOnMap && question.type === 'star-location') ? revealStarId : undefined}
              highlightConstellationId={question.type === 'constellation-recognition' || (revealOnMap && question.type === 'constellation-location') ? question.targetId : undefined}
              isolatedConstellationId={isNeighbourQuestion && !submitted ? question.focusConstellationId : undefined}
              asterismConnections={question.type === 'asterism-recognition' || (submitted && isAsterismDrawing) ? question.asterismConnections : undefined}
              selectedStarIds={isAsterismDrawing ? drawnAsterismStarIds : undefined}
              focusStarId={mapFocusStarId}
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
