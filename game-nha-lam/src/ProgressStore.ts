import {
  CHAPTER1_SAVE_STORAGE_KEY,
  CHAPTER2_SAVE_STORAGE_KEY,
  CHAPTER3_SAVE_STORAGE_KEY,
  CHAPTER4_SAVE_STORAGE_KEY,
  CHAPTER5_SAVE_STORAGE_KEY,
  PROGRESSION_STORAGE_KEY,
} from './config'
import { CheckpointStore } from './chapter1/CheckpointStore'
import { Chapter2CheckpointStore } from './chapter2/Chapter2CheckpointStore'
import { Chapter3CheckpointStore } from './chapter3/Chapter3CheckpointStore'
import { ChapterEntryStore } from './ChapterEntryStore'
import type { ChapterRunState } from './ChapterRunState'
import { Chapter4CheckpointStore } from './chapter4/Chapter4CheckpointStore'
import { Chapter5CheckpointStore } from './chapter5/Chapter5CheckpointStore'

export type ResumeTarget = { scene: string; data?: unknown } | undefined
type ProgressData = { unlocked: number[]; completed: number[] }

export class ProgressStore {
  private readonly chapter1 = new CheckpointStore()
  private readonly chapter2 = new Chapter2CheckpointStore()
  private readonly chapter3 = new Chapter3CheckpointStore()
  private readonly chapter4 = new Chapter4CheckpointStore()
  private readonly chapter5 = new Chapter5CheckpointStore()
  private readonly entries = new ChapterEntryStore()

  hasSave(): boolean {
    return !this.isCompleted(5) && (
      !!this.chapter1.load() || !!this.chapter2.load() ||
      !!this.chapter3.load() || !!this.chapter4.load() || !!this.chapter5.load()
    )
  }

  isUnlocked(chapter: number): boolean {
    if (this.read().unlocked.includes(chapter)) return true
    if (chapter <= 2 && !!this.chapter2.load()) return true
    const savedChapter3 = this.chapter3.load()
    if (chapter <= 3 && !!savedChapter3) return true
    return chapter === 4 && savedChapter3?.checkpoint === 'chapter-complete'
  }

  isCompleted(chapter: number): boolean {
    if (this.read().completed.includes(chapter)) return true
    if (chapter === 1) return !!this.chapter2.load()
    if (chapter === 2) return this.chapter2.load()?.checkpoint === 'chapter-complete'
    if (chapter === 3) return this.chapter3.load()?.checkpoint === 'chapter-complete'
    if (chapter === 4) return this.chapter4.load()?.phase === 'complete'
    return false
  }

  currentChapter(): number {
    if (this.isCompleted(5)) return 5
    if (this.chapter5.load()) return 5
    const chapter4 = this.chapter4.load()
    if (chapter4) return chapter4.phase === 'complete' ? 5 : 4
    const chapter3 = this.chapter3.load()
    if (chapter3?.checkpoint === 'chapter-complete') return 4
    if (chapter3) return 3
    const chapter2 = this.chapter2.load()
    if (chapter2?.checkpoint === 'chapter-complete') return 3
    if (chapter2) return 2
    return 1
  }

  resumeTarget(): ResumeTarget {
    if (this.isCompleted(5)) return undefined
    const chapter5 = this.chapter5.load()
    if (chapter5) return { scene: 'Chapter5', data: chapter5 }
    const chapter4 = this.chapter4.load()
    if (chapter4) {
      return chapter4.phase === 'complete'
        ? { scene: 'Chapter5', data: chapter4 }
        : { scene: 'Chapter4', data: chapter4 }
    }
    const chapter3 = this.chapter3.load()
    if (chapter3) {
      return chapter3.checkpoint === 'chapter-complete'
        ? { scene: 'Chapter4', data: chapter3.state }
        : { scene: 'Chapter3', data: chapter3 }
    }
    const chapter2 = this.chapter2.load()
    if (chapter2) {
      return chapter2.checkpoint === 'chapter-complete'
        ? { scene: 'Chapter3', data: chapter2.state }
        : { scene: 'Chapter2', data: chapter2 }
    }
    const chapter1 = this.chapter1.load()
    return chapter1 ? { scene: 'Chapter1' } : undefined
  }

  chapterStartData(chapter: number): unknown {
    const savedEntry = this.entries.load(chapter)
    if (savedEntry) return savedEntry
    if (chapter === 2) {
      const checkpoint = this.chapter2.load()
      return checkpoint?.checkpoint === 'chapter-start' ? checkpoint.state : undefined
    }
    if (chapter === 3) {
      const checkpoint = this.chapter3.load()
      return checkpoint?.checkpoint === 'chapter-start' ? checkpoint.state : undefined
    }
    if (chapter === 4) {
      return this.chapter4.load() ?? this.chapter3.load()?.state
    }
    if (chapter === 5) {
      return this.chapter5.load() ?? this.entries.load(5) ??
        (this.chapter4.load()?.phase === 'complete' ? this.chapter4.load() : undefined)
    }
    return undefined
  }

  saveChapterEntry(chapter: number, state: ChapterRunState): void {
    this.entries.saveIfMissing(chapter, state)
  }

  complete(chapter: number): void {
    const progress = this.read()
    this.write({
      unlocked: [...new Set([...progress.unlocked, chapter, Math.min(5, chapter + 1)])],
      completed: [...new Set([...progress.completed, chapter])],
    })
  }

  startChapter(chapter: number): void {
    const keys: Partial<Record<number, string>> = {
      1: CHAPTER1_SAVE_STORAGE_KEY,
      2: CHAPTER2_SAVE_STORAGE_KEY,
      3: CHAPTER3_SAVE_STORAGE_KEY,
      5: CHAPTER5_SAVE_STORAGE_KEY,
    }
    const key = keys[chapter]
    if (!key) return
    try {
      localStorage.removeItem(key)
    } catch (error) {
      console.error(`Không thể đặt lại điểm lưu Chương ${chapter}.`, error)
    }
  }

  reset(): void {
    try {
      localStorage.removeItem(CHAPTER1_SAVE_STORAGE_KEY)
      localStorage.removeItem(CHAPTER2_SAVE_STORAGE_KEY)
      localStorage.removeItem(CHAPTER3_SAVE_STORAGE_KEY)
      localStorage.removeItem(CHAPTER4_SAVE_STORAGE_KEY)
      localStorage.removeItem(CHAPTER5_SAVE_STORAGE_KEY)
      localStorage.removeItem(PROGRESSION_STORAGE_KEY)
      this.entries.reset()
    } catch (error) {
      console.error('Không thể xóa tiến trình đã lưu.', error)
    }
  }

  private read(): ProgressData {
    let raw: string | null
    try {
      raw = localStorage.getItem(PROGRESSION_STORAGE_KEY)
    } catch (error) {
      console.error('Không đọc được tiến trình mở khóa.', error)
      return { unlocked: [1], completed: [] }
    }
    if (!raw) return { unlocked: [1], completed: [] }
    try {
      const value: unknown = JSON.parse(raw)
      if (!value || typeof value !== 'object') throw new Error('Dữ liệu không hợp lệ')
      const data = value as Record<string, unknown>
      if (!Array.isArray(data.unlocked) || !Array.isArray(data.completed)) {
        throw new Error('Dữ liệu không hợp lệ')
      }
      const valid = (items: unknown[]) => items.every(
        (item) => Number.isInteger(item) && Number(item) >= 1 && Number(item) <= 5,
      )
      if (!valid(data.unlocked) || !valid(data.completed)) {
        throw new Error('Dữ liệu không hợp lệ')
      }
      return {
        unlocked: [...new Set(data.unlocked as number[])],
        completed: [...new Set(data.completed as number[])],
      }
    } catch (error) {
      console.error('Dữ liệu tiến trình mở khóa không hợp lệ.', error)
      return { unlocked: [1], completed: [] }
    }
  }

  private write(data: ProgressData): void {
    try {
      localStorage.setItem(PROGRESSION_STORAGE_KEY, JSON.stringify(data))
    } catch (error) {
      console.error('Không ghi được tiến trình mở khóa.', error)
    }
  }
}
