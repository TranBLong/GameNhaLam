import Phaser from 'phaser'
import { GAME_HEIGHT, GAME_WIDTH } from '../config'
import type { Chapter4Route } from './Chapter4CheckpointStore'

export class Chapter4Story {
  private readonly dialogue: Phaser.GameObjects.Text
  private readonly notice: Phaser.GameObjects.Text
  private readonly choices: Phaser.GameObjects.Text[] = []

  constructor(private readonly scene: Phaser.Scene) {
    this.dialogue = scene.add.text(20, GAME_HEIGHT - 104, '', {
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

  showRouteChoice(onChoose: (route: Chapter4Route) => void): void {
    this.showDialogue(
      'Cô: Cuối cùng cũng tới thành phố. Có thể có nhiều vật tư, nhưng quái vật cũng đông. Mình nên đi thẳng, hay tìm đường khác?',
    )
    this.addChoice(1, '1. Đi thẳng xuyên thành phố', () => onChoose('walk'))
    this.addChoice(2, '2. Đi đường khác bằng tàu hỏa', () => onChoose('train'))
  }

  showChapterTitle(): void {
    this.scene.add.text(GAME_WIDTH / 2, 124, 'Thành phố hoang tàn', {
      fontFamily: 'monospace',
      fontSize: '22px',
      color: '#ffffff',
      backgroundColor: '#171b20',
      padding: { x: 10, y: 6 },
    }).setOrigin(0.5, 0).setScrollFactor(0).setDepth(40)
  }

  clearChoices(): void {
    this.choices.forEach((choice) => choice.destroy())
    this.choices.length = 0
  }

  private addChoice(index: number, label: string, action: () => void): void {
    const button = this.scene.add.text(
      GAME_WIDTH / 2,
      GAME_HEIGHT / 2 + (index - 1) * 58,
      label,
      {
        fontFamily: 'monospace',
        fontSize: '20px',
        color: '#ffffff',
        backgroundColor: '#315b46',
        padding: { x: 16, y: 10 },
        fixedWidth: 470,
        align: 'center',
      },
    ).setOrigin(0.5).setScrollFactor(0).setDepth(45)
      .setInteractive({ useHandCursor: true })
    button.on('pointerover', () => button.setBackgroundColor('#47785d'))
    button.on('pointerout', () => button.setBackgroundColor('#315b46'))
    button.on('pointerdown', action)
    this.choices.push(button)
  }
}
