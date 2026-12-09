import constellationLines from '../data/constellation-lines.json'
import { CONSTELLATION_NAMES } from '../components/map/StarMap'
import { ASTERISMS } from '../data/asterisms'
import { raDecToVector } from './celestial'

export type QuestionType = 'star-location' | 'star-identification' | 'constellation-location' | 'constellation-recognition' | 'constellation-neighbours' | 'asterism-recognition' | 'asterism-drawing'

export interface ChallengeQuestion {
  id: string
  type: QuestionType
  prompt: string
  targetId: string
  targetLabel: string
  options?: string[]
  asterismConnections?: Array<[string, string]>
  asterismStarIds?: string[]
  focusConstellationId?: string
  neighbourNames?: string[]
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
  { id: 'hyg_30365', name: 'Canopus', constellation: 'Car', popularity: 5 },
  { id: 'hyg_24549', name: 'Capella', constellation: 'Aur', popularity: 5 },
  { id: 'hyg_21368', name: 'Aldebaran', constellation: 'Tau', popularity: 4 },
  { id: 'hyg_37173', name: 'Procyon', constellation: 'CMi', popularity: 4 },
  { id: 'hyg_97338', name: 'Altair', constellation: 'Aql', popularity: 4 },
  { id: 'hyg_101767', name: 'Deneb', constellation: 'Cyg', popularity: 4 },
  { id: 'hyg_65269', name: 'Spica', constellation: 'Vir', popularity: 4 },
  { id: 'hyg_37718', name: 'Pollux', constellation: 'Gem', popularity: 3 },
  { id: 'hyg_36744', name: 'Castor', constellation: 'Gem', popularity: 3 },
  { id: 'hyg_113008', name: 'Fomalhaut', constellation: 'PsA', popularity: 3 },
  { id: 'hyg_7574', name: 'Achernar', constellation: 'Eri', popularity: 3 },
  { id: 'hyg_60530', name: 'Acrux', constellation: 'Cru', popularity: 3 },
  { id: 'hyg_62239', name: 'Mimosa', constellation: 'Cru', popularity: 3 },
  { id: 'hyg_68483', name: 'Hadar', constellation: 'Cen', popularity: 3 },
]

const constellationIds = [...new Set((constellationLines as { features: Array<{ id: string }> }).features.map((feature) => feature.id))]
const popularConstellations = ['Ori', 'UMa', 'Cas', 'Sco', 'Cyg', 'Cru', 'Leo', 'Tau']
const constellations = constellationIds.map((id) => ({ id, name: CONSTELLATION_NAMES[id] ?? id, popularity: popularConstellations.includes(id) ? 5 : 1 }))
const constellationCentres = new Map(((constellationLines as unknown) as { features: Array<{ id: string, geometry: { coordinates: [number, number][][] } }> }).features.map((feature) => {
  const total = { x: 0, y: 0, z: 0 }
  let count = 0
  for (const line of feature.geometry.coordinates) {
    for (const [ra, dec] of line) {
      const direction = raDecToVector(ra < 0 ? ra + 360 : ra, dec)
      total.x += direction.x
      total.y += direction.y
      total.z += direction.z
      count += 1
    }
  }
  const length = Math.hypot(total.x, total.y, total.z) || 1
  return [feature.id, { x: total.x / length, y: total.y / length, z: total.z / length }] as const
}))

interface ProgressItem {
  correct: number
  incorrect: number
  lastAnsweredAt?: number
  lastCorrectAt?: number
}

type Progress = Record<string, ProgressItem>
const storageKey = 'astromap-learning-progress'
const questionTypes: QuestionType[] = ['star-location', 'star-identification', 'constellation-location', 'constellation-recognition', 'constellation-neighbours', 'asterism-recognition', 'asterism-drawing']

function itemsForQuestionType(type: QuestionType) {
  if (type.startsWith('star')) return stars
  if (type.startsWith('constellation')) return constellations
  return ASTERISMS
}

function neighbouringConstellationIds(constellationId: string) {
  const target = constellationCentres.get(constellationId)
  if (!target) return []
  return [...constellationCentres.entries()]
    .filter(([id]) => id !== constellationId)
    .sort(([, left], [, right]) => {
      const leftDistance = target.x * left.x + target.y * left.y + target.z * left.z
      const rightDistance = target.x * right.x + target.y * right.y + target.z * right.z
      return rightDistance - leftDistance
    })
    .slice(0, 3)
    .map(([id]) => id)
}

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
  const learnedStars = stars.filter(({ id }) => (saved[id]?.correct ?? 0) > 0).length
  const availableQuestions = questionTypes.reduce((total, type) => total + itemsForQuestionType(type).length, 0)
  const completedQuestions = questionTypes.reduce((completed, type) => {
    const items = itemsForQuestionType(type)
    return completed + items.filter(({ id }) => {
      const item = saved[`question:${type}:${id}`]
      return (item?.correct ?? 0) + (item?.incorrect ?? 0) > 0
    }).length
  }, 0)
  // Older sessions stored progress by target only, before individual question types were tracked.
  const legacyCompletedQuestions = [...stars, ...constellations, ...ASTERISMS].filter(({ id }) => {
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
    learnedStars,
    totalStars: stars.length,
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

function multiChoices(correctAnswers: string[], pool: string[], offset: number) {
  const alternatives = pool.filter((item) => !correctAnswers.includes(item))
  const distractors = Array.from({ length: 2 }, (_, index) => alternatives[(offset + index) % alternatives.length])
  return [...correctAnswers, ...distractors].sort((left, right) => left.localeCompare(right))
}

export function createChallenge(): ChallengeQuestion[] {
  const rankedStars = rank(stars)
  const rankedConstellations = rank(constellations)
  const rankedAsterisms = rank(ASTERISMS)
  const usedStarIds = new Set<string>()
  const usedConstellationIds = new Set<string>()
  const usedAsterismIds = new Set<string>()
  const nextUnused = <T extends { id: string }>(items: T[], usedIds: Set<string>) => {
    const item = items.find(({ id }) => !usedIds.has(id))
    if (!item) throw new Error('Not enough unique learning targets to create this challenge.')
    usedIds.add(item.id)
    return item
  }

  return Array.from({ length: 10 }, (_, index) => {
    const type: QuestionType = ['star-location', 'star-identification', 'constellation-location', 'constellation-recognition', 'constellation-neighbours', 'asterism-recognition', 'asterism-drawing'][index % 7] as QuestionType
    if (type === 'star-location' || type === 'star-identification') {
      const star = nextUnused(rankedStars, usedStarIds)
      if (type === 'star-location') return { id: `${type}-${index}`, type, targetId: star.id, targetLabel: star.name, prompt: `Find the star ${star.name}.` }
      return { id: `${type}-${index}`, type, targetId: star.id, targetLabel: star.name, prompt: 'What is the highlighted star?', options: choices(star.name, stars.map((item) => item.name), index) }
    }
    if (type === 'asterism-recognition' || type === 'asterism-drawing') {
      const asterism = nextUnused(rankedAsterisms, usedAsterismIds)
      if (type === 'asterism-recognition') {
        return { id: `${type}-${index}`, type, targetId: asterism.id, targetLabel: asterism.name, prompt: 'Which highlighted asterism is this?', options: choices(asterism.name, ASTERISMS.map((item) => item.name), index), asterismConnections: asterism.connections, asterismStarIds: asterism.starIds }
      }
      return { id: `${type}-${index}`, type, targetId: asterism.id, targetLabel: asterism.name, prompt: `Draw ${asterism.name}.`, asterismConnections: asterism.connections, asterismStarIds: asterism.starIds }
    }
    const constellation = nextUnused(rankedConstellations, usedConstellationIds)
    if (type === 'constellation-location') return { id: `${type}-${index}`, type, targetId: constellation.id, targetLabel: constellation.name, prompt: `Find the constellation ${constellation.name}.` }
    if (type === 'constellation-neighbours') {
      const neighbourIds = neighbouringConstellationIds(constellation.id)
      const neighbourNames = neighbourIds.map((id) => constellations.find((item) => item.id === id)?.name).filter((name): name is string => Boolean(name))
      const distractors = constellations.filter(({ id }) => id !== constellation.id && !neighbourIds.includes(id)).map(({ name }) => name)
      return { id: `${type}-${index}`, type, targetId: constellation.id, targetLabel: constellation.name, prompt: `Which constellations neighbour ${constellation.name}?`, options: multiChoices(neighbourNames, distractors, index), focusConstellationId: constellation.id, neighbourNames }
    }
    return { id: `${type}-${index}`, type, targetId: constellation.id, targetLabel: constellation.name, prompt: 'Which highlighted constellation is this?', options: choices(constellation.name, constellations.map((item) => item.name), index) }
  })
}
