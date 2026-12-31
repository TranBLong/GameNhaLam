import Phaser from 'phaser'
import { GAME_HEIGHT, GAME_WIDTH } from './config'
import { ProgressStore } from './ProgressStore'

export class ChapterSelectScene extends Phaser.Scene {
  private readonly progress = new ProgressStore()

  constructor() {
    super('ChapterSelect')
  }

  create(): void {
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x141914).setOrigin(0)
    this.add.text(GAME_WIDTH / 2, 78, 'CHỌN CHƯƠNG', {
      fontFamily: 'monospace',
      fontSize: '32px',
      color: '#e5dfcd',
    }).setOrigin(0.5)
    this.add.text(GAME_WIDTH / 2, 120, 'Chỉ chương đã mở khóa mới có thể chơi lại.', {
      fontFamily: 'monospace',
      fontSize: '15px',
      color: '#a8ad9d',
    }).setOrigin(0.5)
    for (let chapter = 1; chapter <= 5; chapter += 1) {
      this.addChapter(chapter)
    }
    this.addButton(GAME_WIDTH / 2, GAME_HEIGHT - 54, 'Quay lại Main Menu', () => {
      this.scene.start('MainMenu')
    }, '#343b33')
  }

  private addChapter(chapter: number): void {
    const unlocked = this.progress.isUnlocked(chapter)
    const completed = this.progress.isCompleted(chapter)
    const current = unlocked && this.progress.currentChapter() === chapter
    const status = !unlocked ? 'KHÓA' : completed ? 'ĐÃ HOÀN THÀNH' : current ? 'ĐANG CHƠI' : 'ĐÃ MỞ'
    const title = `Chương ${chapter}     ${status}`
    const y = 190 + (chapter - 1) * 78
    this.addButton(GAME_WIDTH / 2, y, title, () => {
      if (!unlocked) return
      this.confirmReplay(chapter)
    }, unlocked ? '#39463a' : '#252925', !unlocked)
    if (current) {
      this.add.text(GAME_WIDTH / 2 + 230, y, '▶', {
        fontFamily: 'monospace',
        fontSize: '18px',
        color: '#e2c76a',
      }).setOrigin(0.5)
    }
  }

  private addButton(
    x: number,
    y: number,
    label: string,
    action: () => void,
    color: string,
    disabled = false,
  ): void {
    const button = this.add.text(x, y, label, {
      fontFamily: 'monospace',
      fontSize: '19px',
      color: disabled ? '#6d716c' : '#f0ebdd',
      backgroundColor: color,
      padding: { x: 24, y: 12 },
      fixedWidth: 430,
      align: 'center',
    }).setOrigin(0.5)
    if (disabled) return
    button.setInteractive({ useHandCursor: true })
    button.on('pointerover', () => button.setBackgroundColor('#59694f'))
    button.on('pointerout', () => button.setBackgroundColor(color))
    button.on('pointerdown', action)
  }

  private confirmReplay(chapter: number): void {
    const panel = this.add.rectangle(
      GAME_WIDTH / 2, GAME_HEIGHT / 2, 570, 190, 0x252a25, 0.98,
    ).setStrokeStyle(2, 0x8e987d).setDepth(20)
    const message = this.add.text(
      GAME_WIDTH / 2,
      GAME_HEIGHT / 2 - 42,
      `Bắt đầu lại Chương ${chapter}?\nĐiểm lưu của chương này sẽ được thay bằng lượt mới.`,
      { fontFamily: 'monospace', fontSize: '17px', color: '#f0ebdd', align: 'center' },
    ).setOrigin(0.5).setDepth(21)
    const start = this.add.text(
      GAME_WIDTH / 2 - 90, GAME_HEIGHT / 2 + 42, 'Chơi chương',
      { fontFamily: 'monospace', fontSize: '17px', color: '#fff', backgroundColor: '#713d36', padding: { x: 12, y: 9 } },
    ).setOrigin(0.5).setDepth(21).setInteractive({ useHandCursor: true })
    const cancel = this.add.text(
      GAME_WIDTH / 2 + 105, GAME_HEIGHT / 2 + 42, 'Hủy',
      { fontFamily: 'monospace', fontSize: '17px', color: '#fff', backgroundColor: '#39463a', padding: { x: 20, y: 9 } },
    ).setOrigin(0.5).setDepth(21).setInteractive({ useHandCursor: true })
    start.on('pointerdown', () => {
      if (!this.progress.isUnlocked(chapter)) return
      const entryState = this.progress.chapterStartData(chapter)
      this.progress.startChapter(chapter)
      this.scene.start(`Chapter${chapter}`, entryState)
    })
    cancel.on('pointerdown', () => {
      panel.destroy()
      message.destroy()
      start.destroy()
      cancel.destroy()
    })
  }
}
