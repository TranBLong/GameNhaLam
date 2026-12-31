import Phaser from 'phaser'
import { FLASHLIGHT_RANGE_PX } from '../config'

export class FlashlightSystem {
  private readonly keyF: Phaser.Input.Keyboard.Key
  private readonly glow: Phaser.GameObjects.Arc
  private enabled = false

  constructor(
    scene: Phaser.Scene,
    private readonly player: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody,
  ) {
    const keyboard = scene.input.keyboard
    if (!keyboard) throw new Error('Keyboard input is unavailable')
    this.keyF = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.F)
    this.glow = scene.add
      .circle(player.x, player.y, FLASHLIGHT_RANGE_PX, 0xffdf8a, 0.08)
      .setDepth(-0.5)
      .setVisible(false)
  }

  get status(): string {
    return `Đèn pin: ${this.enabled ? 'Bật' : 'Tắt'} (F)`
  }

  update(): void {
    if (Phaser.Input.Keyboard.JustDown(this.keyF)) {
      this.enabled = !this.enabled
      this.glow.setVisible(this.enabled)
    }
    this.glow.setPosition(this.player.x, this.player.y)
  }
}
