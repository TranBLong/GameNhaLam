import { CHAPTER2_SAVE_STORAGE_KEY, MAP_HEIGHT, MAP_WIDTH } from '../config'
import { isChapterRunState } from '../ChapterRunState'
import type { ChapterRunState } from '../ChapterRunState'
import type { WorldItemState } from '../chapter1/InventoryItems'

export type Chapter2Checkpoint = {
  checkpoint: 'chapter-start' | 'before-boss' | 'chapter-complete'
  x: number
  y: number
  remainingDistanceKm: number
  state: ChapterRunState
  worldItems: WorldItemState[]
}

export function isChapter2Checkpoint(value: unknown): value is Chapter2Checkpoint {
  if (!value || typeof value !== 'object') return false
  const data = value as Record<string, unknown>
  return (
    ['chapter-start', 'before-boss', 'chapter-complete'].includes(String(data.checkpoint)) &&
    typeof data.x === 'number' &&
    Number.isFinite(data.x) &&
    data.x >= 0 &&
    data.x <= MAP_WIDTH &&
    typeof data.y === 'number' &&
    Number.isFinite(data.y) &&
    data.y >= 0 &&
    data.y <= MAP_HEIGHT &&
    typeof data.remainingDistanceKm === 'number' &&
    Number.isFinite(data.remainingDistanceKm) &&
    isChapterRunState(data.state) &&
    Array.isArray(data.worldItems) &&
    data.worldItems.every((item: unknown) => {
      if (!item || typeof item !== 'object') return false
      const entry = item as Record<string, unknown>
      return (
        typeof entry.id === 'number' &&
        Number.isFinite(entry.id) &&
        typeof entry.x === 'number' &&
        Number.isFinite(entry.x) &&
        entry.x >= 0 &&
        entry.x <= MAP_WIDTH &&
        typeof entry.y === 'number' &&
        Number.isFinite(entry.y) &&
        entry.y >= 0 &&
        entry.y <= MAP_HEIGHT &&
        ['food', 'fuel', 'ammo', 'gun', 'battery'].includes(String(entry.kind))
      )
    })
  )
}

export class Chapter2CheckpointStore {
  load(): Chapter2Checkpoint | null {
    let raw: string | null
    try {
      raw = localStorage.getItem(CHAPTER2_SAVE_STORAGE_KEY)
    } catch (error) {
      console.error('Không đọc được điểm lưu Chương 2.', error)
      return null
    }
    if (!raw) return null
    let parsed: unknown
    try {
      parsed = JSON.parse(raw)
    } catch (error) {
      console.error('Dữ liệu điểm lưu Chương 2 không hợp lệ.', error)
      return null
    }
    if (!isChapter2Checkpoint(parsed)) {
      console.error('Dữ liệu điểm lưu Chương 2 sai cấu trúc.')
      return null
    }
    return parsed
  }

  save(data: Chapter2Checkpoint): void {
    try {
      localStorage.setItem(CHAPTER2_SAVE_STORAGE_KEY, JSON.stringify(data))
    } catch (error) {
      console.error('Không ghi được điểm lưu Chương 2.', error)
    }
  }

}
