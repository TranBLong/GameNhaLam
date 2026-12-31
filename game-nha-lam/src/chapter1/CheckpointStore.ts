import { CHAPTER1_SAVE_STORAGE_KEY } from '../config'

export type CheckpointName = 'chapter-start' | 'after-first-monster' | 'before-boss'
export type ChapterCheckpoint = {
  checkpoint: CheckpointName
  x: number
  y: number
  remainingDistanceKm: number
  firstMonsterDefeated: boolean
}

export class CheckpointStore {
  load(): ChapterCheckpoint | null {
    let raw: string | null
    try {
      raw = localStorage.getItem(CHAPTER1_SAVE_STORAGE_KEY)
    } catch (error) {
      console.error('Không đọc được điểm lưu Chương 1.', error)
      return null
    }
    if (!raw) return null
    let parsed: unknown
    try {
      parsed = JSON.parse(raw)
    } catch (error) {
      console.error('Dữ liệu điểm lưu Chương 1 không hợp lệ.', error)
      return null
    }
    if (!this.isCheckpoint(parsed)) {
      console.error('Dữ liệu điểm lưu Chương 1 sai cấu trúc.')
      return null
    }
    return parsed
  }

  save(data: ChapterCheckpoint): void {
    try {
      localStorage.setItem(CHAPTER1_SAVE_STORAGE_KEY, JSON.stringify(data))
    } catch (error) {
      console.error('Không ghi được điểm lưu Chương 1.', error)
    }
  }

  private isCheckpoint(value: unknown): value is ChapterCheckpoint {
    if (!value || typeof value !== 'object') return false
    const data = value as Record<string, unknown>
    return (
      ['chapter-start', 'after-first-monster', 'before-boss'].includes(
        String(data.checkpoint),
      ) &&
      typeof data.x === 'number' &&
      Number.isFinite(data.x) &&
      typeof data.y === 'number' &&
      Number.isFinite(data.y) &&
      typeof data.remainingDistanceKm === 'number' &&
      Number.isFinite(data.remainingDistanceKm) &&
      typeof data.firstMonsterDefeated === 'boolean'
    )
  }
}
