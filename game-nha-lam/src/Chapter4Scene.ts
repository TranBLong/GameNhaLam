import Phaser from 'phaser'
import { GAME_HEIGHT, GAME_WIDTH } from './config'

export class Chapter4Scene extends Phaser.Scene {
  constructor() {
    super('Chapter4')
  }

  create(): void {
    this.add.text(
      GAME_WIDTH / 2,
      GAME_HEIGHT / 2,
      'Chương 4 — đang chờ nội dung SPEC',
      {
        fontFamily: 'monospace',
        fontSize: '22px',
        color: '#ffffff',
        backgroundColor: '#171b20',
        padding: { x: 18, y: 12 },
      },
    ).setOrigin(0.5)
  }
}
