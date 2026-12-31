import { CHAPTER_ENTRY_STORAGE_KEY } from './config'
import { isChapterRunState } from './ChapterRunState'
import type { ChapterRunState } from './ChapterRunState'

type ChapterEntries = Partial<Record<number, ChapterRunState>>

export class ChapterEntryStore {
  load(chapter: number): ChapterRunState | undefined {
    return this.read()[chapter]
  }

  saveIfMissing(chapter: number, state: ChapterRunState): void {
    const entries = this.read()
    if (entries[chapter]) return
    entries[chapter] = state
    try {
      localStorage.setItem(CHAPTER_ENTRY_STORAGE_KEY, JSON.stringify(entries))
    } catch (error) {
      console.error(`Không lưu được trạng thái đầu Chương ${chapter}.`, error)
    }
  }

  reset(): void {
    try {
      localStorage.removeItem(CHAPTER_ENTRY_STORAGE_KEY)
    } catch (error) {
      console.error('Không thể xóa trạng thái đầu các chương.', error)
    }
  }

  private read(): ChapterEntries {
    let raw: string | null
    try {
      raw = localStorage.getItem(CHAPTER_ENTRY_STORAGE_KEY)
    } catch (error) {
      console.error('Không đọc được trạng thái đầu các chương.', error)
      return {}
    }
    if (!raw) return {}
    try {
      const parsed: unknown = JSON.parse(raw)
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        throw new Error('Dữ liệu trạng thái đầu chương không hợp lệ.')
      }
      const values = parsed as Record<string, unknown>
      const entries: ChapterEntries = {}
      for (let chapter = 1; chapter <= 5; chapter += 1) {
        const state = values[String(chapter)]
        if (state === undefined) continue
        if (isChapterRunState(state)) entries[chapter] = state
        else console.error(`Trạng thái đầu Chương ${chapter} không hợp lệ.`)
      }
      return entries
    } catch (error) {
      console.error('Dữ liệu trạng thái đầu các chương không hợp lệ.', error)
      return {}
    }
  }
}
