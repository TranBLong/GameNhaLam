import type Phaser from 'phaser'
import { GAME_HEIGHT, GAME_WIDTH } from '../config'

export function showChapterEnding(scene: Phaser.Scene): void {
  scene.add
    .text(GAME_WIDTH / 2, GAME_HEIGHT - 42, 'Hết Chương 1 — đi tới cuối đường để sang Chương 2', {
      fontFamily: 'monospace',
      fontSize: '18px',
      color: '#ffffff',
      backgroundColor: '#171b20',
      padding: { x: 12, y: 8 },
    })
    .setOrigin(0.5)
    .setScrollFactor(0)
    .setDepth(40)
}
