import Phaser from 'phaser'
import { audioManager } from '../AudioManager'
import { FLASHLIGHT_ANGLE_DEG, FLASHLIGHT_RANGE_PX } from '../config'

export class FlashlightSystem {
  private readonly keyF: Phaser.Input.Keyboard.Key
  private readonly glow: Phaser.GameObjects.Graphics
  private enabled = false

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly player: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody,
    private readonly rangeMultiplier = 1,
  ) {
    const keyboard = scene.input.keyboard
    if (!keyboard) throw new Error('Keyboard input is unavailable')
    this.keyF = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.F)
    this.glow = scene.add.graphics().setDepth(-0.5)
  }

  get status(): string {
    return `Đèn pin: ${this.enabled ? 'Bật' : 'Tắt'} (F)`
  }

  update(): void {
    if (Phaser.Input.Keyboard.JustDown(this.keyF)) {
      this.enabled = !this.enabled
      audioManager.playSfx(this.enabled ? 'flashlightOn' : 'flashlightOff', 250)
    }
    this.glow.clear()
    if (!this.enabled) return

    // Hướng đèn = góc từ nhân vật tới con trỏ (tính theo tọa độ thế giới)
    const pointer = this.scene.input.activePointer
    const target = this.scene.cameras.main.getWorldPoint(pointer.x, pointer.y)
    const angle = Phaser.Math.Angle.Between(this.player.x, this.player.y, target.x, target.y)
    const half = Phaser.Math.DegToRad(FLASHLIGHT_ANGLE_DEG / 2)

    this.glow.fillStyle(0xffdf8a, 0.25)
    this.glow.slice(
      this.player.x,
      this.player.y,
      FLASHLIGHT_RANGE_PX * this.rangeMultiplier,
      angle - half,
      angle + half,
    )
    this.glow.fillPath()
  }
}
