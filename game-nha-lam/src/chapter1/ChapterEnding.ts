import type Phaser from 'phaser'
import { GAME_HEIGHT, GAME_WIDTH } from '../config'

export function showChapterEnding(scene: Phaser.Scene): void {
  const shade = scene.add
    .rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.8)
    .setOrigin(0)
  const title = scene.add
    .text(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'Hết Chương 1', {
      fontFamily: 'monospace',
      fontSize: '40px',
      color: '#ffffff',
      backgroundColor: '#171b20',
      padding: { x: 24, y: 16 },
    })
    .setOrigin(0.5)
  scene.add.container(0, 0, [shade, title]).setScrollFactor(0).setDepth(40)
}
