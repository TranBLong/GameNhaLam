import { CHAPTER5_SAVE_STORAGE_KEY } from '../config'
import { isChapterRunState } from '../ChapterRunState'
import type { ChapterRunState } from '../ChapterRunState'

export class Chapter5CheckpointStore {
  load(): ChapterRunState | undefined {
    let raw: string | null
    try {
      raw = localStorage.getItem(CHAPTER5_SAVE_STORAGE_KEY)
    } catch (error) {
      console.error('Không đọc được điểm lưu Chương 5.', error)
      return undefined
    }
    if (!raw) return undefined
    try {
      const parsed: unknown = JSON.parse(raw)
      if (isChapterRunState(parsed)) return parsed
      console.error('Dữ liệu điểm lưu Chương 5 sai cấu trúc.')
    } catch (error) {
      console.error('Dữ liệu điểm lưu Chương 5 không hợp lệ.', error)
    }
    return undefined
  }

  save(state: ChapterRunState): void {
    try {
      localStorage.setItem(CHAPTER5_SAVE_STORAGE_KEY, JSON.stringify(state))
    } catch (error) {
      console.error('Không ghi được điểm lưu Chương 5.', error)
    }
  }
}
