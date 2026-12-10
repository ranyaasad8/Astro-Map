import { useEffect, useRef, useState } from 'react'
import { Application, Circle, Container, Graphics, Text } from 'pixi.js'
import { Check, Minus, Plus, Rotate3D, Settings } from 'lucide-react'
import stars from '../../data/stars.json'
import constellationLines from '../../data/constellation-lines.json'
import type { Star } from '../../types/astronomy'
import {
  clampFieldOfView,
  eclipticLongitudeToVector,
  identityQuaternion,
  projectCameraDirection,
  quaternionFromUnitVectors,
  raDecToVector,
  rollCamera,
  rotateCamera,
  rotateVector,
  type Quaternion,
  type Vector3,
} from '../../lib/celestial'

const DRAG_SENSITIVITY = 0.006
// Trackpads emit small pixel deltas, so they need a higher multiplier than
// traditional mouse wheels to make each pinch/scroll gesture feel useful.
const TRACKPAD_ZOOM_SENSITIVITY = 0.3
const MOUSE_WHEEL_ZOOM_SENSITIVITY = 1.2
const DRAG_THRESHOLD = 4

interface ConstellationLineData {
  features: Array<{
    id: string
    geometry: {
      coordinates: [number, number][][]
    }
  }>
}

// d3-celestial's BSD-3-Clause constellation lines, expressed as RA/Dec positions.
// eslint-disable-next-line react-refresh/only-export-components
export const CONSTELLATION_NAMES: Record<string, string> = {
  And: 'Andromeda', Ant: 'Antlia', Aps: 'Apus', Aqr: 'Aquarius', Aql: 'Aquila', Ara: 'Ara', Ari: 'Aries', Aur: 'Auriga', Boo: 'Bootes',
  Cae: 'Caelum', Cam: 'Camelopardalis', Cnc: 'Cancer', CVn: 'Canes Venatici', CMa: 'Canis Major', CMi: 'Canis Minor', Cap: 'Capricornus',
  Car: 'Carina', Cas: 'Cassiopeia', Cen: 'Centaurus', Cep: 'Cepheus', Cet: 'Cetus', Cha: 'Chamaeleon', Cir: 'Circinus', Col: 'Columba',
  Com: 'Coma Berenices', CrA: 'Corona Australis', CrB: 'Corona Borealis', Crv: 'Corvus', Crt: 'Crater', Cru: 'Crux', Cyg: 'Cygnus', Del: 'Delphinus',
  Dor: 'Dorado', Dra: 'Draco', Equ: 'Equuleus', Eri: 'Eridanus', For: 'Fornax', Gem: 'Gemini', Gru: 'Grus', Her: 'Hercules', Hor: 'Horologium',
  Hya: 'Hydra', Hyi: 'Hydrus', Ind: 'Indus', Lac: 'Lacerta', Leo: 'Leo', LMi: 'Leo Minor', Lep: 'Lepus', Lib: 'Libra', Lup: 'Lupus', Lyn: 'Lynx',
  Lyr: 'Lyra', Men: 'Mensa', Mic: 'Microscopium', Mon: 'Monoceros', Mus: 'Musca', Nor: 'Norma', Oct: 'Octans', Oph: 'Ophiuchus', Ori: 'Orion',
  Pav: 'Pavo', Peg: 'Pegasus', Per: 'Perseus', Phe: 'Phoenix', Pic: 'Pictor', Psc: 'Pisces', PsA: 'Piscis Austrinus', Pup: 'Puppis', Pyx: 'Pyxis',
  Ret: 'Reticulum', Sge: 'Sagitta', Sgr: 'Sagittarius', Sco: 'Scorpius', Scl: 'Sculptor', Sct: 'Scutum', Ser: 'Serpens', Sex: 'Sextans', Tau: 'Taurus',
  Tel: 'Telescopium', Tri: 'Triangulum', TrA: 'Triangulum Australe', Tuc: 'Tucana', UMa: 'Ursa Major', UMi: 'Ursa Minor', Vel: 'Vela', Vir: 'Virgo',
  Vol: 'Volans', Vul: 'Vulpecula',
}

const constellationFigures = ((constellationLines as unknown) as ConstellationLineData).features.map((feature) => ({
  id: feature.id,
  polylines: feature.geometry.coordinates.map((line) =>
    line.map(([longitude, declination]) => raDecToVector(longitude < 0 ? longitude + 360 : longitude, declination)),
  ),
}))

const constellationLabelDirections = (() => {
  const totals = new Map<string, Vector3>()
  for (const figure of constellationFigures) {
    for (const line of figure.polylines) {
      for (const direction of line) {
        const total = totals.get(figure.id) ?? { x: 0, y: 0, z: 0 }
        total.x += direction.x
        total.y += direction.y
        total.z += direction.z
        totals.set(figure.id, total)
      }
    }
  }
  return [...totals].map(([id, total]) => {
    const length = Math.hypot(total.x, total.y, total.z)
    return { id, name: CONSTELLATION_NAMES[id] ?? id, direction: { x: total.x / length, y: total.y / length, z: total.z / length } }
  })
})()

const EQUATOR_DIRECTIONS = Array.from({ length: 121 }, (_, index) => raDecToVector(index * 3, 0))
const ECLIPTIC_DIRECTIONS = Array.from({ length: 121 }, (_, index) => eclipticLongitudeToVector(index * 3))
const MERIDIAN_DIRECTIONS = [
  ...Array.from({ length: 61 }, (_, index) => raDecToVector(0, -90 + index * 3)),
  ...Array.from({ length: 61 }, (_, index) => raDecToVector(180, 90 - index * 3)),
]

interface RenderedStar {
  id: string
  constellation: string | null | undefined
  direction: Vector3
  graphic: Graphics
  radius: number
}

function starAppearance(magnitude: number, absoluteMagnitude: number | null | undefined) {
  // Apparent magnitude is logarithmic: lower means brighter to the observer.
  const apparentBrightness = Math.max(0, Math.min(1, (6 - magnitude) / 7))
  const exceptionalBrightness = Math.max(0, Math.min(1, -magnitude / 3))
  const intrinsicAttenuation = typeof absoluteMagnitude === 'number' && Number.isFinite(absoluteMagnitude)
    ? 1 - Math.min(0.38, Math.max(0, (absoluteMagnitude - 2) / 10) * 0.38)
    : 1
  // Keep the faint end large enough to remain visible and selectable without inflating bright stars.
  const radius = 1 + 3.5 * apparentBrightness ** 1.55 + 1.5 * exceptionalBrightness
  const alpha = Math.min(1, (0.23 + 0.84 * apparentBrightness ** 0.72 + 0.08 * exceptionalBrightness) * intrinsicAttenuation)
  const glowAlpha = Math.max(0, Math.min(0.17, (1.4 - magnitude) * 0.045 + 0.05 * exceptionalBrightness))

  return { radius, alpha, glowAlpha }
}

interface StarMapProps {
  compact?: boolean
  showControls?: boolean
  highlightStarId?: string
  highlightConstellationId?: string
  isolatedConstellationId?: string
  asterismConnections?: Array<[string, string]>
  selectedStarIds?: string[]
  focusStarId?: string
  initialSettings?: MapSettings
  onSettingsChange?: (settings: MapSettings) => void
  onStarSelected?: (star: Star) => void
  heightClassName?: string
}

export interface MapSettings {
  constellationLines: boolean
  constellationNames: boolean
  equator: boolean
  ecliptic: boolean
  meridian: boolean
}

const DEFAULT_MAP_SETTINGS: MapSettings = {
  constellationLines: true,
  constellationNames: true,
  equator: true,
  ecliptic: true,
  meridian: true,
}

function StarMap({ compact = false, showControls = !compact, highlightStarId, highlightConstellationId, isolatedConstellationId, asterismConnections, selectedStarIds, focusStarId, initialSettings, onSettingsChange, onStarSelected, heightClassName }: StarMapProps) {
  const configuredSettings = initialSettings ?? DEFAULT_MAP_SETTINGS
  const containerRef = useRef<HTMLDivElement>(null)
  const redrawRef = useRef<(() => void) | null>(null)
  const animateConstellationLinesRef = useRef<((show: boolean) => void) | null>(null)
  const animateConstellationNamesRef = useRef<((show: boolean) => void) | null>(null)
  const animateEquatorRef = useRef<((show: boolean) => void) | null>(null)
  const animateEclipticRef = useRef<((show: boolean) => void) | null>(null)
  const animateMeridianRef = useRef<((show: boolean) => void) | null>(null)
  const zoomInRef = useRef<(() => void) | null>(null)
  const zoomOutRef = useRef<(() => void) | null>(null)
  const rotateViewRef = useRef<(() => void) | null>(null)
  const constellationOpacityRef = useRef(1)
  const constellationLineOpacityRef = useRef(0.8)
  const constellationNamesOpacityRef = useRef(1)
  const equatorOpacityRef = useRef(1)
  const eclipticOpacityRef = useRef(1)
  const meridianOpacityRef = useRef(1)
  const showConstellationLinesRef = useRef(configuredSettings.constellationLines)
  const showConstellationNamesRef = useRef(configuredSettings.constellationNames)
  const showEquatorRef = useRef(configuredSettings.equator)
  const showEclipticRef = useRef(configuredSettings.ecliptic)
  const showMeridianRef = useRef(configuredSettings.meridian)
  const selectedStarIdRef = useRef<string | null>(null)
  const selectedStarIdsRef = useRef(selectedStarIds ?? [])
  const [selectedStar, setSelectedStar] = useState<string | null>(null)
  const [showConstellationLines, setShowConstellationLines] = useState(configuredSettings.constellationLines)
  const [showConstellationNames, setShowConstellationNames] = useState(configuredSettings.constellationNames)
  const [showEquator, setShowEquator] = useState(configuredSettings.equator)
  const [showEcliptic, setShowEcliptic] = useState(configuredSettings.ecliptic)
  const [showMeridian, setShowMeridian] = useState(configuredSettings.meridian)
  const [constellationLineOpacity, setConstellationLineOpacity] = useState(80)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [fieldOfViewLabel, setFieldOfViewLabel] = useState(70)

  useEffect(() => {
    selectedStarIdsRef.current = selectedStarIds ?? []
    redrawRef.current?.()
  }, [selectedStarIds])

  const toggleConstellationLines = () => {
    const show = !showConstellationLines
    setShowConstellationLines(show)
    animateConstellationLinesRef.current?.(show)
    onSettingsChange?.({ constellationLines: show, constellationNames: showConstellationNamesRef.current, equator: showEquatorRef.current, ecliptic: showEclipticRef.current, meridian: showMeridianRef.current })
  }

  const updateConstellationLineOpacity = (value: number) => {
    const opacity = value / 100
    setConstellationLineOpacity(value)
    constellationLineOpacityRef.current = opacity
    redrawRef.current?.()
  }

  const toggleConstellationNames = () => {
    const show = !showConstellationNames
    setShowConstellationNames(show)
    animateConstellationNamesRef.current?.(show)
    onSettingsChange?.({ constellationLines: showConstellationLinesRef.current, constellationNames: show, equator: showEquatorRef.current, ecliptic: showEclipticRef.current, meridian: showMeridianRef.current })
  }

  const toggleEquator = () => {
    const show = !showEquator
    setShowEquator(show)
    animateEquatorRef.current?.(show)
    onSettingsChange?.({ constellationLines: showConstellationLinesRef.current, constellationNames: showConstellationNamesRef.current, equator: show, ecliptic: showEclipticRef.current, meridian: showMeridianRef.current })
  }

  const toggleEcliptic = () => {
    const show = !showEcliptic
    setShowEcliptic(show)
    animateEclipticRef.current?.(show)
    onSettingsChange?.({ constellationLines: showConstellationLinesRef.current, constellationNames: showConstellationNamesRef.current, equator: showEquatorRef.current, ecliptic: show, meridian: showMeridianRef.current })
  }

  const toggleMeridian = () => {
    const show = !showMeridian
    setShowMeridian(show)
    animateMeridianRef.current?.(show)
    onSettingsChange?.({ constellationLines: showConstellationLinesRef.current, constellationNames: showConstellationNamesRef.current, equator: showEquatorRef.current, ecliptic: showEclipticRef.current, meridian: show })
  }

  const openSettings = () => setSettingsOpen(true)

  const closeSettings = () => setSettingsOpen(false)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    const mapContainer = container

    let app: Application | undefined
    let observer: ResizeObserver | undefined
    let removeListeners: (() => void) | undefined
    let initialized = false
    let cancelled = false
    const stopFades = new Set<() => void>()

    async function createMap() {
      const instance = new Application()
      app = instance
      await instance.init({
        backgroundColor: 0x000208,
        antialias: true,
        resolution: Math.min(window.devicePixelRatio || 1, 2),
        autoDensity: true,
      })

      initialized = true
      if (cancelled || !containerRef.current) {
        instance.destroy(true, { children: true })
        app = undefined
        return
      }

      const canvas = instance.canvas
      canvas.style.touchAction = 'none'
      canvas.setAttribute('aria-label', 'Interactive celestial sphere. Drag to look around and use the mouse wheel to zoom.')
      mapContainer.appendChild(canvas)

      const sky = new Container()
      instance.stage.addChild(sky)
      const equator = new Graphics()
      const ecliptic = new Graphics()
      const meridian = new Graphics()
      const constellationLayer = new Graphics()
      const constellationHighlightLayer = new Graphics()
      const asterismHighlightLayer = new Graphics()
      const selectedStarHighlight = new Graphics()
      const constellationLabelLayer = new Container()
      const northPole = new Graphics().circle(0, 0, 5).fill(0x08306b)
      const southPole = new Graphics().circle(0, 0, 5).fill(0xb22222)
      const northPoleLabel = new Text({ text: 'N', style: { fill: 0x0041c2, fontFamily: 'DM Sans, sans-serif', fontWeight: 'bold', fontSize: 33 } })
      const southPoleLabel = new Text({ text: 'S', style: { fill: 0xf01e2c, fontFamily: 'DM Sans, sans-serif', fontWeight: 'bold', fontSize: 33} })
      northPoleLabel.anchor.set(0.5, 1)
      southPoleLabel.anchor.set(0.5, 1)
   const constellationLabels = constellationLabelDirections.map(({ id, name, direction }) => {
  const label = new Text({
    text: name.toUpperCase(),
    style: {
      fill: 0xc4b5fd,
      fontFamily: 'DM Sans, sans-serif',
      fontSize: 11
    }
  })

  label.anchor.set(0.5)
  constellationLabelLayer.addChild(label)

  return { id, direction, label }
})

      sky.addChild(equator, ecliptic, meridian, constellationLayer, constellationHighlightLayer, northPole, southPole)

      let cameraOrientation: Quaternion = identityQuaternion()
      let fieldOfView = 70
      let dragging = false
      let dragDistance = 0
      let lastX = 0
      let lastY = 0
      let suppressTap = false
      const touchPointers = new Map<number, { x: number; y: number }>()
      let pinchStartDistance = 0
      let pinchStartFieldOfView = fieldOfView
      let pinching = false

      const renderedStars: RenderedStar[] = (stars as Star[]).map((star) => {
        const { radius, alpha, glowAlpha } = starAppearance(star.magnitude, star.absoluteMagnitude)
        const graphic = new Graphics()
        if (glowAlpha > 0) {
          graphic.circle(0, 0, radius * 2.15).fill({ color: 0xffffff, alpha: glowAlpha })
        }
        graphic.circle(0, 0, radius).fill({
          color: 0xffffff,
          alpha,
        })
        if (star.id === highlightStarId) graphic.circle(0, 0, radius + 5).stroke({ color: 0xff3344, width: 2 })
        graphic.eventMode = 'static'
        graphic.cursor = 'pointer'
        // Leave the tiny stars visually subtle, but give them a slightly more
        // forgiving invisible tap/click target for trackpads and touch screens.
        if (radius < 2.25) graphic.hitArea = new Circle(0, 0, Math.max(radius * 2.15, radius + 3.25))
        graphic.on('pointertap', () => {
          if (!suppressTap) {
            const wasSelected = selectedStarIdRef.current === star.id
            selectedStarIdRef.current = wasSelected ? null : star.id
            setSelectedStar(wasSelected ? null : star.name ?? star.designation ?? star.id)
            onStarSelected?.(star)
            redrawRef.current?.()
          }
        })
        sky.addChild(graphic)
        return { id: star.id, constellation: star.constellation, direction: raDecToVector(star.ra, star.dec), graphic, radius }
      })
      const focusStar = (stars as Star[]).find((star) => star.id === focusStarId)
      if (focusStar) cameraOrientation = quaternionFromUnitVectors(raDecToVector(focusStar.ra, focusStar.dec), { x: 0, y: 0, z: -1 })
      sky.addChild(asterismHighlightLayer, selectedStarHighlight, constellationLabelLayer, northPoleLabel, southPoleLabel)

      const redraw = () => {
        const width = instance.screen.width
        const height = instance.screen.height
        const edge = Math.max(width, height) * 0.08

        const drawLine = (graphic: Graphics, directions: Vector3[], color: number, visible: boolean, opacity: number) => {
          graphic.clear()
          graphic.alpha = visible ? opacity : 0
          if (!visible) return
          let previousPoint: { x: number; y: number } | null = null
          for (const direction of directions) {
            const projection = projectCameraDirection(rotateVector(direction, cameraOrientation), width, height, fieldOfView)
            const isOnScreen = projection !== null
              && projection.x >= -edge && projection.x <= width + edge
              && projection.y >= -edge && projection.y <= height + edge
            if (projection && isOnScreen && previousPoint) graphic.moveTo(previousPoint.x, previousPoint.y).lineTo(projection.x, projection.y)
            previousPoint = projection && isOnScreen ? projection : null
          }
          graphic.stroke({ color, alpha: 0.6, width: 1 })
        }
        drawLine(equator, EQUATOR_DIRECTIONS, 0x7dd3fc, showEquatorRef.current, equatorOpacityRef.current)
        drawLine(ecliptic, ECLIPTIC_DIRECTIONS, 0xfbbf24, showEclipticRef.current, eclipticOpacityRef.current)
        drawLine(meridian, MERIDIAN_DIRECTIONS, 0x34d399, showMeridianRef.current, meridianOpacityRef.current)

        const positionPole = (marker: Graphics, label: Text, direction: Vector3) => {
          const projection = projectCameraDirection(rotateVector(direction, cameraOrientation), width, height, fieldOfView)
          marker.visible = projection !== null
            && projection.x >= -edge && projection.x <= width + edge
            && projection.y >= -edge && projection.y <= height + edge
          label.visible = marker.visible
          if (projection && marker.visible) {
            marker.position.set(projection.x, projection.y)
            label.position.set(projection.x, projection.y - 10)
          }
        }
        positionPole(northPole, northPoleLabel, raDecToVector(0, 90))
        positionPole(southPole, southPoleLabel, raDecToVector(0, -90))

        for (const rendered of renderedStars) {
          const cameraDirection = rotateVector(rendered.direction, cameraOrientation)
          const projection = projectCameraDirection(cameraDirection, width, height, fieldOfView)
          const isOnScreen = (!isolatedConstellationId || rendered.constellation === isolatedConstellationId) && projection !== null
            && projection.x >= -edge && projection.x <= width + edge
            && projection.y >= -edge && projection.y <= height + edge

          rendered.graphic.visible = isOnScreen
          if (projection && isOnScreen) {
            rendered.graphic.position.set(projection.x, projection.y)
            // This remains a 2D circle; the restrained scaling is only a depth cue.
            const depthScale = Math.max(0.72, Math.min(1.1, projection.scale / (Math.min(width, height) / 2)))
            rendered.graphic.scale.set(depthScale)
          }
        }

        const starById = new Map(renderedStars.map((star) => [star.id, star]))
        const drawStarConnections = (graphic: Graphics, connections: Array<[string, string]>, color: number, width: number) => {
          graphic.clear()
          for (const [fromId, toId] of connections) {
            const from = starById.get(fromId)
            const to = starById.get(toId)
            if (!from?.graphic.visible || !to?.graphic.visible) continue
            graphic.moveTo(from.graphic.x, from.graphic.y).lineTo(to.graphic.x, to.graphic.y)
          }
          if (connections.length > 0) graphic.stroke({ color, alpha: 0.9, width })
        }
        drawStarConnections(asterismHighlightLayer, asterismConnections ?? [], 0x5eead4, 2.5)

        selectedStarHighlight.clear()
        const highlightedStarIds = new Set([selectedStarIdRef.current, ...selectedStarIdsRef.current])
        for (const id of highlightedStarIds) {
          const selectedStarGraphic = starById.get(id ?? '')
          if (!selectedStarGraphic?.graphic.visible) continue
          const selectionRadius = selectedStarGraphic.radius * selectedStarGraphic.graphic.scale.x + 5
          selectedStarHighlight.circle(selectedStarGraphic.graphic.x, selectedStarGraphic.graphic.y, selectionRadius)
            .stroke({ color: 0xfda4af, alpha: 0.95, width: 2 })
        }

        for (const { id, direction, label } of constellationLabels) {
          const projection = projectCameraDirection(rotateVector(direction, cameraOrientation), width, height, fieldOfView)
          label.visible = showConstellationNamesRef.current && (!isolatedConstellationId || id === isolatedConstellationId) && projection !== null
            && projection.x >= 0 && projection.x <= width
            && projection.y >= 0 && projection.y <= height
          if (projection && label.visible) label.position.set(projection.x, projection.y)
        }

        constellationLayer.clear()
        constellationHighlightLayer.clear()
        constellationLayer.alpha = showConstellationLinesRef.current
          ? constellationOpacityRef.current * constellationLineOpacityRef.current
          : 0
        constellationLabelLayer.alpha = showConstellationNamesRef.current ? constellationNamesOpacityRef.current : 0
        if (showConstellationLinesRef.current) {
          for (const constellation of constellationFigures) {
            if (isolatedConstellationId && constellation.id !== isolatedConstellationId) continue
            for (const line of constellation.polylines) {
              let previousPoint: { x: number; y: number } | null = null
              for (const direction of line) {
                const projection = projectCameraDirection(rotateVector(direction, cameraOrientation), width, height, fieldOfView)
                const isOnScreen = projection !== null
                  && projection.x >= -edge && projection.x <= width + edge
                  && projection.y >= -edge && projection.y <= height + edge
                if (projection && isOnScreen && previousPoint) {
                  constellationLayer.moveTo(previousPoint.x, previousPoint.y).lineTo(projection.x, projection.y)
                }
                previousPoint = projection && isOnScreen ? projection : null
              }
            }
          }
          constellationLayer.stroke({ color: 0xa78bfa, alpha: 0.55, width: 1.25 })
        }
        if (highlightConstellationId) {
          for (const constellation of constellationFigures) {
            if (constellation.id !== highlightConstellationId) continue
            for (const line of constellation.polylines) {
              let previousPoint: { x: number; y: number } | null = null
              for (const direction of line) {
                const projection = projectCameraDirection(rotateVector(direction, cameraOrientation), width, height, fieldOfView)
                const isOnScreen = projection !== null
                  && projection.x >= -edge && projection.x <= width + edge
                  && projection.y >= -edge && projection.y <= height + edge
                if (projection && isOnScreen && previousPoint) {
                  constellationHighlightLayer.moveTo(previousPoint.x, previousPoint.y).lineTo(projection.x, projection.y)
                }
                previousPoint = projection && isOnScreen ? projection : null
              }
            }
          }
          constellationHighlightLayer.stroke({ color: 0xfda4af, alpha: 0.95, width: 3 })
        }
      }

      redrawRef.current = redraw
      const createFade = (
        opacityRef: { current: number },
        visibleRef: { current: boolean },
        applyOpacity: (opacity: number) => void,
      ) => {
        let activeFade: (() => void) | undefined
        return (show: boolean) => {
        activeFade?.()
        if (show) {
          visibleRef.current = true
          opacityRef.current = 0
          redraw()
        }
        const startingOpacity = opacityRef.current
        const targetOpacity = show ? 1 : 0
        const startedAt = performance.now()
        const tick = () => {
          const progress = Math.min(1, (performance.now() - startedAt) / 360)
          const opacity = startingOpacity + (targetOpacity - startingOpacity) * progress
          opacityRef.current = opacity
          applyOpacity(opacity)
          if (progress === 1) {
            instance.ticker.remove(tick)
            stopFades.delete(stop)
            activeFade = undefined
            if (!show) {
              visibleRef.current = false
              redraw()
            }
          }
        }
        const stop = () => instance.ticker.remove(tick)
        activeFade = stop
        stopFades.add(stop)
        instance.ticker.add(tick)
        }
      }
      animateConstellationLinesRef.current = createFade(
        constellationOpacityRef,
        showConstellationLinesRef,
        (opacity) => { constellationLayer.alpha = opacity * constellationLineOpacityRef.current },
      )
      animateConstellationNamesRef.current = createFade(
        constellationNamesOpacityRef,
        showConstellationNamesRef,
        (opacity) => { constellationLabelLayer.alpha = opacity },
      )
      animateEquatorRef.current = createFade(equatorOpacityRef, showEquatorRef, (opacity) => { equator.alpha = opacity })
      animateEclipticRef.current = createFade(eclipticOpacityRef, showEclipticRef, (opacity) => { ecliptic.alpha = opacity })
      animateMeridianRef.current = createFade(meridianOpacityRef, showMeridianRef, (opacity) => { meridian.alpha = opacity })
      zoomInRef.current = () => {
        fieldOfView = clampFieldOfView(fieldOfView - 10)
        setFieldOfViewLabel(Math.round(fieldOfView))
        redraw()
      }
      zoomOutRef.current = () => {
        fieldOfView = clampFieldOfView(fieldOfView + 10)
        setFieldOfViewLabel(Math.round(fieldOfView))
        redraw()
      }
      rotateViewRef.current = () => {
        cameraOrientation = rollCamera(cameraOrientation, Math.PI / 10)
        redraw()
      }

      const resize = () => {
        instance.renderer.resize(Math.max(1, mapContainer.clientWidth), Math.max(1, mapContainer.clientHeight))
        redraw()
      }

      const handleWheel = (event: WheelEvent) => {
        event.preventDefault()
        const zoomSensitivity = event.deltaMode === WheelEvent.DOM_DELTA_PIXEL
          ? TRACKPAD_ZOOM_SENSITIVITY
          : MOUSE_WHEEL_ZOOM_SENSITIVITY
        fieldOfView = clampFieldOfView(fieldOfView + event.deltaY * zoomSensitivity)
        setFieldOfViewLabel(Math.round(fieldOfView))
        redraw()
      }

      const handleDown = (event: PointerEvent) => {
        if (event.pointerType === 'touch') {
          touchPointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
          canvas.setPointerCapture(event.pointerId)

          if (touchPointers.size === 2) {
            const [first, second] = [...touchPointers.values()]
            pinchStartDistance = Math.hypot(first.x - second.x, first.y - second.y)
            pinchStartFieldOfView = fieldOfView
            pinching = true
            dragging = false
            suppressTap = true
            return
          }
        }

        dragging = true
        dragDistance = 0
        lastX = event.clientX
        lastY = event.clientY
        canvas.setPointerCapture(event.pointerId)
      }

      const handleMove = (event: PointerEvent) => {
        if (event.pointerType === 'touch') {
          if (!touchPointers.has(event.pointerId)) return
          touchPointers.set(event.pointerId, { x: event.clientX, y: event.clientY })

          if (touchPointers.size >= 2 && pinchStartDistance > 0) {
            const [first, second] = [...touchPointers.values()]
            const currentDistance = Math.hypot(first.x - second.x, first.y - second.y)
            if (currentDistance > 0) {
              fieldOfView = clampFieldOfView(pinchStartFieldOfView * (pinchStartDistance / currentDistance))
              setFieldOfViewLabel(Math.round(fieldOfView))
              redraw()
            }
            suppressTap = true
            return
          }
        }

        if (!dragging) return
        const deltaX = event.clientX - lastX
        const deltaY = event.clientY - lastY
        dragDistance += Math.hypot(deltaX, deltaY)
        cameraOrientation = rotateCamera(cameraOrientation, deltaX * DRAG_SENSITIVITY, -deltaY * DRAG_SENSITIVITY)
        lastX = event.clientX
        lastY = event.clientY
        redraw()
      }

      const handleUp = (event: PointerEvent) => {
        if (event.pointerType === 'touch') {
          const wasPinching = pinching
          touchPointers.delete(event.pointerId)
          if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId)

          if (touchPointers.size < 2) {
            pinchStartDistance = 0
            pinching = false
          }

          if (touchPointers.size === 1) {
            const remainingPointer = [...touchPointers.values()][0]
            dragging = true
            dragDistance = 0
            lastX = remainingPointer.x
            lastY = remainingPointer.y
          } else {
            dragging = false
          }

          suppressTap = wasPinching || dragDistance > DRAG_THRESHOLD
          if (touchPointers.size === 0) window.setTimeout(() => { suppressTap = false }, 0)
          return
        }

        if (!dragging) return
        dragging = false
        suppressTap = dragDistance > DRAG_THRESHOLD
        if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId)
        window.setTimeout(() => { suppressTap = false }, 0)
      }

      canvas.addEventListener('wheel', handleWheel, { passive: false })
      canvas.addEventListener('pointerdown', handleDown)
      canvas.addEventListener('pointermove', handleMove)
      canvas.addEventListener('pointerup', handleUp)
      canvas.addEventListener('pointercancel', handleUp)
      canvas.addEventListener('lostpointercapture', handleUp)
      removeListeners = () => {
        canvas.removeEventListener('wheel', handleWheel)
        canvas.removeEventListener('pointerdown', handleDown)
        canvas.removeEventListener('pointermove', handleMove)
        canvas.removeEventListener('pointerup', handleUp)
        canvas.removeEventListener('pointercancel', handleUp)
        canvas.removeEventListener('lostpointercapture', handleUp)
      }

      observer = new ResizeObserver(resize)
      observer.observe(mapContainer)
      resize()
    }

    void createMap()
    return () => {
      cancelled = true
      observer?.disconnect()
      removeListeners?.()
      for (const stop of stopFades) stop()
      redrawRef.current = null
      animateConstellationLinesRef.current = null
      animateConstellationNamesRef.current = null
      animateEquatorRef.current = null
      animateEclipticRef.current = null
      animateMeridianRef.current = null
      zoomInRef.current = null
      zoomOutRef.current = null
      rotateViewRef.current = null
      if (initialized && app) {
        app.destroy(true, { children: true })
        app = undefined
      }
    }
  }, [])

  return (
    <div className={`relative overflow-hidden rounded-xl ${compact ? 'h-full' : heightClassName ?? 'h-[calc(100vh-124px)]'}`}>
      <div ref={containerRef} className="h-full w-full overflow-hidden rounded-xl" />
      <span aria-hidden="true" className="DMSans-font pointer-events-none absolute left-2 top-2 z-10 rounded-r-md bg-black/45 px-2 py-1 text-[12px] tracking-wide text-white/75">
        {fieldOfViewLabel}° FOV
      </span>
      {showControls && <div className="absolute bottom-2 right-2 z-20 flex flex-col gap-1 sm:bottom-5 sm:right-5 sm:gap-2">
        <button type="button" aria-label="Open map settings" onClick={openSettings} className="app-button grid size-11 place-items-center bg-black/30 text-white/80 backdrop-blur-sm sm:size-13">
          <Settings size={28} strokeWidth={1.6} />
        </button>
        <button type="button" aria-label="Rotate field of view" onClick={() => rotateViewRef.current?.()} className="app-button grid size-11 place-items-center bg-black/30 text-white/80 backdrop-blur-sm sm:size-13"><Rotate3D size={29} strokeWidth={1.6} /></button>
        <button type="button" aria-label="Zoom in" onClick={() => zoomInRef.current?.()} className="app-button grid size-11 place-items-center bg-black/30 text-white/80 backdrop-blur-sm sm:size-13"><Plus size={30} strokeWidth={1.6} /></button>
        <button type="button" aria-label="Zoom out" onClick={() => zoomOutRef.current?.()} className="app-button grid size-11 place-items-center bg-black/30 text-white/80 backdrop-blur-sm sm:size-13"><Minus size={30} strokeWidth={1.6} /></button>
      </div>}
      {showControls && <section
        aria-label="Map settings"
        aria-hidden={!settingsOpen}
        className={`map-settings absolute right-0 top-3 z-20 w-[min(360px,94vw)] rounded-l-[2rem] bg-zinc-800/95 px-5 py-5 text-white shadow-2xl transition-transform duration-300 ease-out will-change-transform sm:top-20 sm:w-[min(390px,92vw)] sm:px-7 sm:py-6 ${compact ? 'max-h-[calc(100%-1.5rem)] overflow-y-auto md:max-h-none md:overflow-visible' : ''} ${settingsOpen ? 'translate-x-0' : 'pointer-events-none translate-x-full'}`}
      >
          <h2 className="mb-4 text-center text-lg font-bold settings-text sm:mb-5 sm:text-xl">Map Settings</h2>
          <div className="space-y-3 text-sm settings-text sm:space-y-3.5 sm:text-base">
            <div className="space-y-2">
              <SettingToggle label="Constellation Lines" checked={showConstellationLines} onToggle={toggleConstellationLines} />
              <SettingSlider value={constellationLineOpacity} onChange={updateConstellationLineOpacity} />
            </div>
            <SettingToggle label="Constellation Names" checked={showConstellationNames} onToggle={toggleConstellationNames} />
            <SettingToggle label="Show Equator" checked={showEquator} onToggle={toggleEquator} />
            <SettingToggle label="Show Ecliptic" checked={showEcliptic} onToggle={toggleEcliptic} />
            <SettingToggle label="Show Meridian" checked={showMeridian} onToggle={toggleMeridian} />
          </div>
          <button type="button" onClick={closeSettings} className="settings-button mx-auto mt-5 block rounded-xl bg-yellow-200 px-5 py-2 text-sm text-black sm:mt-6 sm:text-base">CLOSE</button>
      </section>}
      {!compact && selectedStar && (
        <p className="absolute right-3 top-3 rounded bg-transparent /70 px-3 py-2 text-sm text-white font-semibold border-amber-400 ">
         {selectedStar}
        </p>
      )}
    </div>
  )
}

function SettingToggle({ label, checked, onToggle }: { label: string; checked: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={checked}
      className="settings-text flex w-full items-center justify-between text-left text-sm sm:text-base"
    >
      <span>{label}</span>
      <span
        className={`grid size-5 place-items-center rounded border-2 border-yellow-200 text-black ${
          checked ? "bg-yellow-200" : "bg-transparent"
        }`}
      >
        {checked && <Check size={18} strokeWidth={3} />}
      </span>
    </button>
  )
}

function SettingSlider({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  return (
    <label className="block pl-1 text-xs text-white/80 sm:text-sm">
      <span className="mb-1.5 flex items-center justify-between gap-3">
        <span>Set constellation lines opacity</span>
        <output className="text-white">{value}%</output>
      </span>
      <input
        aria-label="Set constellation lines opacity"
        className="h-1.5 w-full cursor-pointer accent-yellow-200"
        type="range"
        min="20"
        max="100"
        step="5"
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  )
}

export default StarMap
