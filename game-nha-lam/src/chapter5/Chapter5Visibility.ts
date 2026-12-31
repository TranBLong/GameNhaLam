import Phaser from 'phaser'
import {
  CHAPTER5_VISION_MULTIPLIER,
  FLASHLIGHT_RANGE_PX,
  GAME_HEIGHT,
  GAME_WIDTH,
} from '../config'

export class Chapter5Visibility {
  private readonly maskShape: Phaser.GameObjects.Graphics
  private readonly shade: Phaser.GameObjects.Rectangle
  private readonly mask: Phaser.Display.Masks.GeometryMask

  constructor(scene: Phaser.Scene) {
    this.maskShape = scene.add.graphics().setScrollFactor(0)
    this.maskShape.fillStyle(0xffffff)
    this.maskShape.fillCircle(
      GAME_WIDTH / 2,
      GAME_HEIGHT / 2,
      FLASHLIGHT_RANGE_PX * CHAPTER5_VISION_MULTIPLIER,
    )
    this.mask = this.maskShape.createGeometryMask()
    this.mask.invertAlpha = true
    this.maskShape.setVisible(false)
    this.shade = scene.add.rectangle(
      0, 0, GAME_WIDTH, GAME_HEIGHT, 0x080b0c, 0.68,
    ).setOrigin(0).setScrollFactor(0).setDepth(8).setMask(this.mask)
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, this.destroy, this)
  }

  destroy(): void {
    this.shade.clearMask()
    this.shade.destroy()
    this.mask.destroy()
    this.maskShape.destroy()
  }
}
