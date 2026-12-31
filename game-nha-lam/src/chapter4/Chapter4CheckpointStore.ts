import { isChapterRunState } from '../ChapterRunState'
import type { ChapterRunState } from '../ChapterRunState'
import type { WorldItemState } from '../chapter1/InventoryItems'
import {
  CHAPTER4_SAVE_STORAGE_KEY,
  CHAPTER4_SUPPLY_BOXES,
  CHAPTER4_TRAIN_MONSTER_GOAL,
  CHAPTER4_WALK_SEGMENT_LENGTHS_KM,
  MAP_HEIGHT,
  MAP_WIDTH,
} from '../config'

export type Chapter4Route = 'walk' | 'train'
export type Chapter4Phase = 'choice' | 'city' | 'station' | 'train' | 'wreck' | 'boss' | 'complete'
export type Chapter4Checkpoint = {
  route?: Chapter4Route
  phase: Chapter4Phase
  segment: number
  remainingDistanceKm: number
  trainKills: number
  trainEncounterStarted: boolean
  bossDefeated: boolean
  openedSupplyBoxes: boolean[]
  x: number
  y: number
  state: ChapterRunState
  worldItems: WorldItemState[]
  futureWorldItems: WorldItemState[][]
}

function isWorldItem(value: unknown): value is WorldItemState {
  if (!value || typeof value !== 'object') return false
  const item = value as Record<string, unknown>
  return Number.isInteger(item.id) && typeof item.x === 'number' &&
    Number.isFinite(item.x) && item.x >= 0 && item.x <= MAP_WIDTH &&
    typeof item.y === 'number' && Number.isFinite(item.y) &&
    item.y >= 0 && item.y <= MAP_HEIGHT &&
    ['food', 'fuel', 'ammo', 'gun', 'battery'].includes(String(item.kind))
}

function hasValidRoutePhase(route: unknown, phase: unknown): boolean {
  if (phase === 'choice') return route === undefined
  if (route === 'walk') return phase === 'city' || phase === 'complete'
  return route === 'train' &&
    ['station', 'train', 'wreck', 'boss', 'complete'].includes(String(phase))
}

export function isChapter4Checkpoint(value: unknown): value is Chapter4Checkpoint {
  if (!value || typeof value !== 'object') return false
  const data = value as Record<string, unknown>
  return (
    ['choice', 'city', 'station', 'train', 'wreck', 'boss', 'complete'].includes(String(data.phase)) &&
    (data.route === undefined || data.route === 'walk' || data.route === 'train') &&
    hasValidRoutePhase(data.route, data.phase) &&
    Number.isInteger(data.segment) && Number(data.segment) >= 0 &&
    Number(data.segment) < CHAPTER4_WALK_SEGMENT_LENGTHS_KM.length &&
    typeof data.remainingDistanceKm === 'number' && Number.isFinite(data.remainingDistanceKm) &&
    Number.isInteger(data.trainKills) && Number(data.trainKills) >= 0 &&
    Number(data.trainKills) <= CHAPTER4_TRAIN_MONSTER_GOAL &&
    typeof data.bossDefeated === 'boolean' && typeof data.trainEncounterStarted === 'boolean' &&
    Array.isArray(data.openedSupplyBoxes) &&
    data.openedSupplyBoxes.length === CHAPTER4_SUPPLY_BOXES &&
    data.openedSupplyBoxes.every((opened) => typeof opened === 'boolean') &&
    typeof data.x === 'number' && Number.isFinite(data.x) && data.x >= 0 && data.x <= MAP_WIDTH &&
    typeof data.y === 'number' && Number.isFinite(data.y) && data.y >= 0 && data.y <= MAP_HEIGHT &&
    isChapterRunState(data.state) && Array.isArray(data.worldItems) &&
    data.worldItems.every(isWorldItem) && Array.isArray(data.futureWorldItems) &&
    data.futureWorldItems.length === CHAPTER4_WALK_SEGMENT_LENGTHS_KM.length &&
    data.futureWorldItems.every((items) => Array.isArray(items) && items.every(isWorldItem))
  )
}

export class Chapter4CheckpointStore {
  load(): Chapter4Checkpoint | undefined {
    let raw: string | null
    try {
      raw = localStorage.getItem(CHAPTER4_SAVE_STORAGE_KEY)
    } catch (error) {
      console.error('Không đọc được điểm lưu Chương 4.', error)
      return undefined
    }
    if (!raw) return undefined
    try {
      const parsed: unknown = JSON.parse(raw)
      if (isChapter4Checkpoint(parsed)) return parsed
      console.error('Dữ liệu điểm lưu Chương 4 sai cấu trúc.')
    } catch (error) {
      console.error('Dữ liệu điểm lưu Chương 4 không hợp lệ.', error)
    }
    return undefined
  }

  save(checkpoint: Chapter4Checkpoint): void {
    try {
      localStorage.setItem(CHAPTER4_SAVE_STORAGE_KEY, JSON.stringify(checkpoint))
    } catch (error) {
      console.error('Không ghi được điểm lưu Chương 4.', error)
    }
  }
}
