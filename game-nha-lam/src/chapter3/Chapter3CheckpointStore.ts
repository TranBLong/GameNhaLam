import {
  CHAPTER3_SAVE_STORAGE_KEY,
  CHAPTER3_SUPPLY_BOX_XS,
  MAP_HEIGHT,
  MAP_WIDTH,
} from '../config'
import { isChapterRunState } from '../ChapterRunState'
import type { ChapterRunState } from '../ChapterRunState'
import type { WorldItemState } from '../chapter1/InventoryItems'

export type Chapter3Checkpoint = {
  checkpoint: 'chapter-start' | 'progress' | 'before-boss' | 'boss-defeated' | 'chapter-complete'
  x: number
  y: number
  remainingDistanceKm: number
  state: ChapterRunState
  worldItems: WorldItemState[]
  openedSupplyBoxes: boolean[]
  openingShown: boolean
  houseVisited: boolean
  vehicleBroken: boolean
  bossDefeated: boolean
}

export function isChapter3Checkpoint(value: unknown): value is Chapter3Checkpoint {
  if (!value || typeof value !== 'object') return false
  const data = value as Record<string, unknown>
  const checkpoints = [
    'chapter-start',
    'progress',
    'before-boss',
    'boss-defeated',
    'chapter-complete',
  ]
  return (
    checkpoints.includes(String(data.checkpoint)) &&
    typeof data.x === 'number' && Number.isFinite(data.x) &&
    data.x >= 0 && data.x <= MAP_WIDTH &&
    typeof data.y === 'number' && Number.isFinite(data.y) &&
    data.y >= 0 && data.y <= MAP_HEIGHT &&
    typeof data.remainingDistanceKm === 'number' &&
    Number.isFinite(data.remainingDistanceKm) &&
    isChapterRunState(data.state) &&
    Array.isArray(data.worldItems) && data.worldItems.every(isWorldItem) &&
    Array.isArray(data.openedSupplyBoxes) &&
    data.openedSupplyBoxes.length === CHAPTER3_SUPPLY_BOX_XS.length &&
    data.openedSupplyBoxes.every((opened) => typeof opened === 'boolean') &&
    typeof data.openingShown === 'boolean' &&
    typeof data.houseVisited === 'boolean' &&
    typeof data.vehicleBroken === 'boolean' &&
    typeof data.bossDefeated === 'boolean'
  )
}

function isWorldItem(value: unknown): value is WorldItemState {
  if (!value || typeof value !== 'object') return false
  const item = value as Record<string, unknown>
  return (
    typeof item.id === 'number' && Number.isFinite(item.id) &&
    typeof item.x === 'number' && Number.isFinite(item.x) &&
    item.x >= 0 && item.x <= MAP_WIDTH &&
    typeof item.y === 'number' && Number.isFinite(item.y) &&
    item.y >= 0 && item.y <= MAP_HEIGHT &&
    ['food', 'fuel', 'ammo', 'gun', 'battery'].includes(String(item.kind))
  )
}

export class Chapter3CheckpointStore {
  load(): Chapter3Checkpoint | null {
    let raw: string | null
    try {
      raw = localStorage.getItem(CHAPTER3_SAVE_STORAGE_KEY)
    } catch (error) {
      console.error('Không đọc được điểm lưu Chương 3.', error)
      return null
    }
    if (!raw) return null
    let parsed: unknown
    try {
      parsed = JSON.parse(raw)
    } catch (error) {
      console.error('Dữ liệu điểm lưu Chương 3 không hợp lệ.', error)
      return null
    }
    if (!isChapter3Checkpoint(parsed)) {
      console.error('Dữ liệu điểm lưu Chương 3 sai cấu trúc.')
      return null
    }
    return parsed
  }

  save(data: Chapter3Checkpoint): void {
    try {
      localStorage.setItem(CHAPTER3_SAVE_STORAGE_KEY, JSON.stringify(data))
    } catch (error) {
      console.error('Không ghi được điểm lưu Chương 3.', error)
    }
  }
}
