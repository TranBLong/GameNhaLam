import Phaser from 'phaser'
import { GAME_HEIGHT, GAME_WIDTH, MAP_HEIGHT, MAP_WIDTH } from './config'

export function addAtmosphere(scene: Phaser.Scene, chapter = 1): void {
  const vignette = scene.add.graphics().setScrollFactor(0).setDepth(18)
  vignette.fillStyle(0x090b0c, 0.42)
  vignette.fillRect(0, 0, 90, GAME_HEIGHT)
  vignette.fillRect(GAME_WIDTH - 90, 0, 90, GAME_HEIGHT)
  vignette.fillRect(0, 0, GAME_WIDTH, 60)
  vignette.fillRect(0, GAME_HEIGHT - 60, GAME_WIDTH, 60)

  const fogColor = chapter === 2 ? 0x82aaa4 : chapter === 5 ? 0xc3ad7b : 0x9ba7a2
  for (let index = 0; index < 12; index += 1) {
    const dust = scene.add.rectangle(
      Phaser.Math.Between(20, MAP_WIDTH - 20),
      Phaser.Math.Between(80, MAP_HEIGHT - 80),
      Phaser.Math.Between(20, 48),
      2,
      fogColor,
      0.12,
    ).setDepth(-0.2)
    scene.tweens.add({
      targets: dust,
      x: dust.x + Phaser.Math.Between(-120, 120),
      y: dust.y + Phaser.Math.Between(-20, 20),
      alpha: 0.04,
      duration: Phaser.Math.Between(4000, 8000),
      yoyo: true,
      repeat: -1,
    })
  }

  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    vignette.destroy()
  })
}
