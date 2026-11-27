import constellationLines from '../data/constellation-lines.json'
import { CONSTELLATION_NAMES } from '../components/map/StarMap'

export type QuestionType = 'star-location' | 'star-identification' | 'constellation-location' | 'constellation-recognition'

export interface ChallengeQuestion {
  id: string
  type: QuestionType
  prompt: string
  targetId: string
  targetLabel: string
  options?: string[]
}

const stars = [
  { id: 'hyg_32263', name: 'Sirius', constellation: 'CMa', popularity: 5 },
  { id: 'hyg_11734', name: 'Polaris', constellation: 'UMi', popularity: 5 },
  { id: 'hyg_27919', name: 'Betelgeuse', constellation: 'Ori', popularity: 5 },
  { id: 'hyg_24378', name: 'Rigel', constellation: 'Ori', popularity: 4 },
  { id: 'hyg_90979', name: 'Vega', constellation: 'Lyr', popularity: 4 },
  { id: 'hyg_69451', name: 'Arcturus', constellation: 'Boo', popularity: 4 },
  { id: 'hyg_49528', name: 'Regulus', constellation: 'Leo', popularity: 3 },
  { id: 'hyg_80519', name: 'Antares', constellation: 'Sco', popularity: 3 },
]

const constellationIds = [...new Set((constellationLines as { features: Array<{ id: string }> }).features.map((feature) => feature.id))]
const popularConstellations = ['Ori', 'UMa', 'Cas', 'Sco', 'Cyg', 'Cru', 'Leo', 'Tau']
const constellations = constellationIds.map((id) => ({ id, name: CONSTELLATION_NAMES[id] ?? id, popularity: popularConstellations.includes(id) ? 5 : 1 }))

interface ProgressItem {
  correct: number
  incorrect: number
  lastAnsweredAt?: number
  lastCorrectAt?: number
}

type Progress = Record<string, ProgressItem>
const storageKey = 'astromap-learning-progress'
const questionTypes: QuestionType[] = ['star-location', 'star-identification', 'constellation-location', 'constellation-recognition']

function progress(): Progress {
  try { return JSON.parse(localStorage.getItem(storageKey) ?? '{}') as Progress } catch { return {} }
}

function updateProgress(saved: Progress, id: string, correct: boolean) {
  const item = saved[id] ?? { correct: 0, incorrect: 0 }
  const now = Date.now()
  return {
    ...saved,
    [id]: {
      ...item,
      [correct ? 'correct' : 'incorrect']: item[correct ? 'correct' : 'incorrect'] + 1,
      lastAnsweredAt: now,
      ...(correct ? { lastCorrectAt: now } : {}),
    },
  }
}

export function recordAnswer(id: string, correct: boolean, type: QuestionType) {
  const saved = progress()
  const withItemProgress = updateProgress(saved, id, correct)
  const questionKey = `question:${type}:${id}`
  localStorage.setItem(storageKey, JSON.stringify(updateProgress(withItemProgress, questionKey, correct)))
}

export function getLearningProgress() {
  const saved = progress()
  const learnedConstellations = constellations.filter(({ id }) => (saved[id]?.correct ?? 0) > 0).length
  const availableQuestions = stars.length * 2 + constellations.length * 2
  const completedQuestions = questionTypes.reduce((completed, type) => {
    const items = type.startsWith('star') ? stars : constellations
    return completed + items.filter(({ id }) => {
      const item = saved[`question:${type}:${id}`]
      return (item?.correct ?? 0) + (item?.incorrect ?? 0) > 0
    }).length
  }, 0)
  // Older sessions stored progress by target only, before individual question types were tracked.
  const legacyCompletedQuestions = [...stars, ...constellations].filter(({ id }) => {
    const item = saved[id]
    const hasAttempt = (item?.correct ?? 0) + (item?.incorrect ?? 0) > 0
    const hasTypedAttempt = questionTypes.some((type) => {
      const typedItem = saved[`question:${type}:${id}`]
      return (typedItem?.correct ?? 0) + (typedItem?.incorrect ?? 0) > 0
    })
    return hasAttempt && !hasTypedAttempt
  }).length

  return {
    learnedConstellations,
    totalConstellations: constellations.length,
    completedQuestions: completedQuestions + legacyCompletedQuestions,
    availableQuestions,
  }
}

function rank<T extends { id: string; popularity: number }>(items: T[]) {
  const saved = progress()
  const now = Date.now()
  return [...items].sort((left, right) => {
    const leftProgress = saved[left.id] ?? { correct: 0, incorrect: 0 }
    const rightProgress = saved[right.id] ?? { correct: 0, incorrect: 0 }
    const score = (item: T, itemProgress: ProgressItem) => {
      const attempts = itemProgress.correct + itemProgress.incorrect
      // Unseen, popular objects come first. Correct answers lengthen the time before review;
      // mistakes bring an object back much sooner.
      if (attempts === 0) return 100 + item.popularity * 5
      const accuracy = itemProgress.correct / attempts
      const reviewIntervalHours = Math.min(24 * 30, 6 * 2 ** Math.min(itemProgress.correct, 7))
      const hoursSinceLastAttempt = itemProgress.lastAnsweredAt
        ? Math.max(0, (now - itemProgress.lastAnsweredAt) / (60 * 60 * 1000))
        : reviewIntervalHours * 2
      const overdueReview = Math.min(30, (hoursSinceLastAttempt / reviewIntervalHours) * 12)
      const needsPractice = itemProgress.incorrect * 4 + (1 - accuracy) * 18
      const masteredPenalty = Math.min(18, itemProgress.correct * 2)
      return item.popularity * 4 + overdueReview + needsPractice - masteredPenalty
    }
    const difference = score(right, rightProgress) - score(left, leftProgress)
    return difference || left.id.localeCompare(right.id)
  })
}

function choices(answer: string, pool: string[], offset: number) {
  const alternatives = pool.filter((item) => item !== answer)
  return [answer, ...Array.from({ length: 3 }, (_, index) => alternatives[(offset + index) % alternatives.length])]
    .sort((a, b) => a.localeCompare(b))
}

export function createChallenge(): ChallengeQuestion[] {
  const rankedStars = rank(stars)
  const rankedConstellations = rank(constellations)
  const usedStarIds = new Set<string>()
  const usedConstellationIds = new Set<string>()
  const nextUnused = <T extends { id: string }>(items: T[], usedIds: Set<string>) => {
    const item = items.find(({ id }) => !usedIds.has(id))
    if (!item) throw new Error('Not enough unique learning targets to create this challenge.')
    usedIds.add(item.id)
    return item
  }

  return Array.from({ length: 10 }, (_, index) => {
    const type: QuestionType = ['star-location', 'star-identification', 'constellation-location', 'constellation-recognition'][index % 4] as QuestionType
    if (type === 'star-location' || type === 'star-identification') {
      const star = nextUnused(rankedStars, usedStarIds)
      if (type === 'star-location') return { id: `${type}-${index}`, type, targetId: star.id, targetLabel: star.name, prompt: `Find the star ${star.name}.` }
      return { id: `${type}-${index}`, type, targetId: star.id, targetLabel: star.name, prompt: 'What is the highlighted star?', options: choices(star.name, stars.map((item) => item.name), index) }
    }
    const constellation = nextUnused(rankedConstellations, usedConstellationIds)
    if (type === 'constellation-location') return { id: `${type}-${index}`, type, targetId: constellation.id, targetLabel: constellation.name, prompt: `Find the constellation ${constellation.name}.` }
    return { id: `${type}-${index}`, type, targetId: constellation.id, targetLabel: constellation.name, prompt: 'Which highlighted constellation is this?', options: choices(constellation.name, constellations.map((item) => item.name), index) }
  })
}
