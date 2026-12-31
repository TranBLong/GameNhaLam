import Phaser from 'phaser'
import { tutorialDialogs } from '../data/dialogs'
import { GAME_HEIGHT, GAME_WIDTH } from '../config'

export class TutorialSystem {
  private readonly overlay: Phaser.GameObjects.Container
  private readonly content: Phaser.GameObjects.Text
  private readonly nextButton: Phaser.GameObjects.Text
  private index = 0
  isOpen = true

  constructor(scene: Phaser.Scene) {
    const shade = scene.add
      .rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.86)
      .setOrigin(0)
      .setInteractive()
    this.content = scene.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2, '', {
      fontFamily: 'monospace',
      fontSize: '24px',
      color: '#f5f2e9',
      align: 'center',
      wordWrap: { width: GAME_WIDTH * 0.8 },
      lineSpacing: 12,
    }).setOrigin(0.5)
    this.nextButton = scene.add.text(
      GAME_WIDTH / 2,
      GAME_HEIGHT * 0.8,
      '',
      {
        fontFamily: 'monospace',
        fontSize: '20px',
        color: '#111111',
        backgroundColor: '#f4d35e',
        padding: { x: 24, y: 12 },
      },
    ).setOrigin(0.5).setInteractive({ useHandCursor: true }).setScrollFactor(0)
    const skipButton = scene.add.text(
      GAME_WIDTH - GAME_WIDTH / 12,
      GAME_HEIGHT * 0.8,
      'Bỏ qua',
      {
        fontFamily: 'monospace',
        fontSize: '18px',
        color: '#ffffff',
        backgroundColor: '#424242',
        padding: { x: 16, y: 12 },
      },
    ).setOrigin(0.5).setInteractive({ useHandCursor: true }).setScrollFactor(0)
    this.overlay = scene.add.container(0, 0, [shade, this.content, this.nextButton, skipButton])
      .setScrollFactor(0)
      .setDepth(30)
    this.nextButton.on('pointerdown', this.advance, this)
    skipButton.on('pointerdown', this.close, this)
    this.renderStep()
  }

  private advance(): void {
    this.index += 1
    if (this.index >= tutorialDialogs.length) {
      this.close()
      return
    }
    this.renderStep()
  }

  private renderStep(): void {
    const entry = tutorialDialogs[this.index]
    this.content.setText([
      `HƯỚNG DẪN ${this.index + 1}/${tutorialDialogs.length}`,
      entry.title,
      entry.instruction,
      entry.dialogue,
    ].filter(Boolean).join('\n\n'))
    this.nextButton.setText(
      this.index === tutorialDialogs.length - 1 ? 'Bắt đầu' : 'Tiếp',
    )
  }

  private close(): void {
    this.isOpen = false
    this.overlay.setVisible(false)
  }
}
