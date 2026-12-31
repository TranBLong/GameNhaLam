import Phaser from 'phaser'
import {
  ARMOR_BOSS_SHOT_TRACE_DURATION_MS,
  GAME_HEIGHT,
  GAME_WIDTH,
} from '../config'

export class Chapter3Story {
  private readonly dialogue: Phaser.GameObjects.Text
  private readonly notice: Phaser.GameObjects.Text

  constructor(private readonly scene: Phaser.Scene) {
    this.dialogue = scene.add.text(20, GAME_HEIGHT - 112, '', {
      fontFamily: 'monospace',
      fontSize: '16px',
      color: '#ffffff',
      backgroundColor: '#171b20',
      padding: { x: 12, y: 8 },
      wordWrap: { width: GAME_WIDTH - 40 },
    }).setScrollFactor(0).setDepth(42)
    this.notice = scene.add.text(20, GAME_HEIGHT - 38, '', {
      fontFamily: 'monospace',
      fontSize: '16px',
      color: '#ffffff',
      backgroundColor: '#315b46',
      padding: { x: 10, y: 6 },
    }).setScrollFactor(0).setDepth(42)
  }

  showDialogue(text: string): void {
    this.dialogue.setText(text)
    this.notice.setText('')
  }

  showNotice(text: string): void {
    this.notice.setText(text)
  }

  showChapterTitle(): void {
    this.scene.add.text(GAME_WIDTH / 2, 124, 'Vùng nông quê nhà', {
      fontFamily: 'monospace',
      fontSize: '18px',
      color: '#ffffff',
      backgroundColor: '#171b20',
      padding: { x: 10, y: 6 },
    }).setOrigin(0.5, 0).setScrollFactor(0).setDepth(40)
    this.scene.add.text(GAME_WIDTH / 2, 160, 'Quân Khu 18 nằm ngược hướng, mình phải quay về quê.', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#ffffff',
      backgroundColor: '#171b20',
      padding: { x: 8, y: 4 },
    }).setOrigin(0.5, 0).setScrollFactor(0).setDepth(40)
  }

  showLightSwipe(x: number, y: number): void {
    const swipe = this.scene.add.rectangle(
      x - GAME_WIDTH / 2,
      y,
      GAME_WIDTH,
      3,
      0xe9f7ff,
      0.95,
    ).setDepth(30)
    this.scene.tweens.add({
      targets: swipe,
      x: x + GAME_WIDTH / 2,
      alpha: 0,
      duration: ARMOR_BOSS_SHOT_TRACE_DURATION_MS,
      onComplete: () => swipe.destroy(),
    })
  }
}
