import Phaser from 'phaser'
import { GAME_HEIGHT, GAME_WIDTH } from '../config'
import { ProgressStore } from '../ProgressStore'

export function showChapter5Credits(scene: Phaser.Scene): void {
  new ProgressStore().complete(5)
  scene.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x101410)
    .setOrigin(0).setScrollFactor(0).setDepth(45)
  scene.add.text(
    GAME_WIDTH / 2, GAME_HEIGHT / 2 - 70, 'HOÀN THÀNH TRÒ CHƠI',
    { fontFamily: 'monospace', fontSize: '36px', color: '#e5dfcd' },
  ).setOrigin(0.5).setScrollFactor(0).setDepth(46)
  scene.add.text(
    GAME_WIDTH / 2, GAME_HEIGHT / 2,
    'Danh sách người thực hiện sẽ được bổ sung.',
    { fontFamily: 'monospace', fontSize: '17px', color: '#b8c0b2' },
  ).setOrigin(0.5).setScrollFactor(0).setDepth(46)
  const menu = scene.add.text(
    GAME_WIDTH / 2, GAME_HEIGHT - 82, 'Quay về Menu chính',
    {
      fontFamily: 'monospace',
      fontSize: '19px',
      color: '#ffffff',
      backgroundColor: '#39463a',
      padding: { x: 18, y: 10 },
    },
  ).setOrigin(0.5).setScrollFactor(0).setDepth(48)
    .setInteractive({ useHandCursor: true })
  menu.on('pointerdown', () => scene.scene.start('MainMenu'))
}
