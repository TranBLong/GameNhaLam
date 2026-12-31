import Phaser from 'phaser'
import { audioManager } from '../AudioManager'
import {
  ARMOR_BOSS_CHARGE_PREPARE_SECONDS,
  ARMOR_BOSS_SHOT_CHANCE_PERCENT,
  ARMOR_BOSS_SHOT_DAMAGE,
  ARMOR_BOSS_SHOT_INTERVAL_SECONDS,
  ARMOR_BOSS_SHOT_RANGE_PX,
  ARMOR_BOSS_SHOT_TRACE_DURATION_MS,
} from '../config'

export class ArmorRangedAttack {
  private cooldown = ARMOR_BOSS_SHOT_INTERVAL_SECONDS
  private prepareRemaining = 0
  private lockedTarget?: Phaser.Math.Vector2

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly player: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody,
    private readonly bossPosition: () => Phaser.Math.Vector2,
    private readonly damagePlayer: (damage: number) => void,
  ) {}

  get status(): string {
    return this.prepareRemaining > 0
      ? `Armor khóa mục tiêu: ${this.prepareRemaining.toFixed(1)} giây`
      : ''
  }

  update(deltaSeconds: number, canAttack: boolean): boolean {
    if (this.prepareRemaining > 0) {
      this.prepareRemaining = Math.max(0, this.prepareRemaining - deltaSeconds)
      if (this.prepareRemaining === 0) this.fire()
      return true
    }
    if (!canAttack) return false
    this.cooldown -= deltaSeconds
    if (this.cooldown > 0) return false
    this.cooldown = ARMOR_BOSS_SHOT_INTERVAL_SECONDS
    if (
      Phaser.Math.Distance.Between(
        this.bossPosition().x,
        this.bossPosition().y,
        this.player.x,
        this.player.y,
      ) > ARMOR_BOSS_SHOT_RANGE_PX ||
      Math.random() * 100 >= ARMOR_BOSS_SHOT_CHANCE_PERCENT
    ) return false
    this.lockedTarget = new Phaser.Math.Vector2(this.player.x, this.player.y)
    audioManager.playSfx('bossWarning', 1000)
    this.prepareRemaining = ARMOR_BOSS_CHARGE_PREPARE_SECONDS
    return true
  }

  private fire(): void {
    audioManager.playSfx('monsterAttack', 800)
    const target = this.lockedTarget
    if (!target) throw new Error('Armor Boss shot has no locked target')
    this.lockedTarget = undefined
    const origin = this.bossPosition()
    const trace = this.scene.add
      .line(0, origin.x, origin.y, target.x, target.y, 0xf05a47, 0.9)
      .setOrigin(0, 0)
      .setDepth(5)
    this.scene.tweens.add({
      targets: trace,
      alpha: 0,
      duration: ARMOR_BOSS_SHOT_TRACE_DURATION_MS,
      onComplete: () => trace.destroy(),
    })
    if (
      Phaser.Math.Distance.Between(
        target.x,
        target.y,
        this.player.x,
        this.player.y,
      ) <= this.player.displayWidth / 2
    ) this.damagePlayer(ARMOR_BOSS_SHOT_DAMAGE)
  }
}
