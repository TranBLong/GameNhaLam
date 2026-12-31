import Phaser from 'phaser'
import { audioManager } from '../AudioManager'
import type { PhoneSystem } from './PhoneSystem'
import { distanceToSegment } from '../chapter3/CombatGeometry'
import {
  MAP_HEIGHT,
  MAP_WIDTH,
  MONSTER_CHARGE_DAMAGE,
  MONSTER_CHARGE_MAX_DISTANCE_PX,
  MONSTER_CHARGE_PREPARE_SECONDS,
  MONSTER_CHARGE_RECOVERY_SECONDS,
  MONSTER_DETECTION_RADIUS_PX,
  MONSTER_MAX_HP,
  MONSTER_STUN_BRAIN_GAIN_PERCENT,
  MONSTER_STUN_MAX_SECONDS,
  MONSTER_STUN_MIN_SECONDS,
  MONSTER_WAVE_CHARGE_SECONDS,
  MONSTER_WAVE_HP_MULTIPLIER,
  MONSTER_WAVE_RANGE_PX,
  MONSTER_WAVE_RECOVERY_SECONDS,
} from '../config'

export type AttackState = 'wander' | 'wave-charge' | 'wave-recover' | 'charge-prepare' | 'charge-recover' | 'dead'
export type MonsterActor = {
  root: Phaser.GameObjects.Container
  body: Phaser.GameObjects.Arc
  warning: Phaser.GameObjects.Arc
  target: Phaser.Math.Vector2
  state: AttackState
  hp: number
  timer: number
  alerted: boolean
}
type Gunshot = { start: Phaser.Math.Vector2; end: Phaser.Math.Vector2; damage: number }

export class MonsterCombat {
  private chargeTarget?: Phaser.Math.Vector2
  private destroyed = false

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly player: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody,
    private readonly phone: PhoneSystem,
    private readonly monster: MonsterActor,
    private readonly stunPlayer: (duration: number) => void,
    private readonly baseHealth = MONSTER_MAX_HP,
    private readonly waveHealthMultiplier = MONSTER_WAVE_HP_MULTIPLIER,
    private readonly defeatedEvent = 'monster-defeated',
    private readonly canTakeDamage: () => boolean = () => true,
    private readonly applyDamage?: (damage: number) => boolean,
    private readonly waveStunDuration?: number,
    private readonly destroyOnDefeat = true,
  ) {
    scene.events.on('gunshot', this.onGunshot, this)
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, this.onShutdown, this)
  }

  startWaveCharge(): void {
    this.chargeTarget = undefined
    this.monster.state = 'wave-charge'
    this.monster.timer = MONSTER_WAVE_CHARGE_SECONDS
    this.monster.hp *= this.waveHealthMultiplier
    this.monster.warning.setVisible(true)
  }

  startChargePrepare(target?: Phaser.Math.Vector2, prepareSeconds = MONSTER_CHARGE_PREPARE_SECONDS): void {
    this.monster.state = 'charge-prepare'
    this.monster.timer = prepareSeconds
    this.chargeTarget = target?.clone()
  }

  update(deltaSeconds: number): void {
    if (this.monster.state === 'wave-charge') {
      this.updateWave(deltaSeconds)
    } else if (this.monster.state === 'charge-prepare') {
      this.updateCharge(deltaSeconds)
    } else if (this.monster.state === 'wave-recover' || this.monster.state === 'charge-recover') {
      this.updateRecovery(deltaSeconds)
    }
  }

  destroy(): void {
    if (this.destroyed) return
    this.destroyed = true
    this.scene.events.off('gunshot', this.onGunshot, this)
    this.scene.events.off(Phaser.Scenes.Events.SHUTDOWN, this.onShutdown, this)
  }

  private updateWave(deltaSeconds: number): void {
    this.monster.timer -= deltaSeconds
    if (this.monster.timer > 0) {
      return
    }
    this.monster.warning.setVisible(false)
    const distance = Phaser.Math.Distance.Between(
      this.monster.root.x,
      this.monster.root.y,
      this.player.x,
      this.player.y,
    )
    if (distance <= MONSTER_WAVE_RANGE_PX) {
      audioManager.playSfx('wave', 500)
      this.phone.receiveWaveAttack(MONSTER_STUN_BRAIN_GAIN_PERCENT)
      this.stunPlayer(this.waveStunDuration ??
        Phaser.Math.FloatBetween(MONSTER_STUN_MIN_SECONDS, MONSTER_STUN_MAX_SECONDS))
    }
    this.monster.hp = Math.min(this.monster.hp, this.baseHealth)
    this.monster.state = 'wave-recover'
    this.monster.timer = MONSTER_WAVE_RECOVERY_SECONDS
  }

  private updateCharge(deltaSeconds: number): void {
    this.monster.timer -= deltaSeconds
    if (this.monster.timer > 0) {
      return
    }
    const target = this.chargeTarget ??
      new Phaser.Math.Vector2(this.player.x, this.player.y)
    const direction = new Phaser.Math.Vector2(
      target.x - this.monster.root.x,
      target.y - this.monster.root.y,
    )
    const distance = direction.length()
    if (distance > 0) {
      direction.normalize().scale(Math.min(distance, MONSTER_CHARGE_MAX_DISTANCE_PX))
      this.monster.root.x = Phaser.Math.Clamp(this.monster.root.x + direction.x, 0, MAP_WIDTH)
      this.monster.root.y = Phaser.Math.Clamp(this.monster.root.y + direction.y, 0, MAP_HEIGHT)
    }
    if (
      Phaser.Math.Distance.Between(
        this.monster.root.x,
        this.monster.root.y,
        this.player.x,
        this.player.y,
      ) <= this.monster.body.radius + this.player.displayWidth / 2
    ) {
      this.phone.takeDamage(MONSTER_CHARGE_DAMAGE)
    }
    this.monster.state = 'charge-recover'
    this.monster.timer = MONSTER_CHARGE_RECOVERY_SECONDS
    this.chargeTarget = undefined
  }

  private updateRecovery(deltaSeconds: number): void {
    this.monster.timer -= deltaSeconds
    if (this.monster.timer <= 0) {
      this.monster.state = 'wander'
      this.monster.target.set(
        Phaser.Math.Between(0, MAP_WIDTH),
        Phaser.Math.Between(0, MAP_HEIGHT),
      )
    }
  }

  private onGunshot(shot: Gunshot): void {
    if (this.monster.state === 'dead') {
      return
    }
    if (
      this.canTakeDamage() &&
      distanceToSegment(
        this.monster.root.x,
        this.monster.root.y,
        shot.start,
        shot.end,
      ) <= this.monster.body.radius
    ) {
      const defeated = this.applyDamage
        ? this.applyDamage(shot.damage)
        : (this.monster.hp -= shot.damage) <= 0
      audioManager.playSfx(defeated ? 'bossDefeat' : 'hit', defeated ? 700 : 120, defeated ? 0.8 : 0.45)
      if (defeated) {
        this.monster.state = 'dead'
        this.scene.cameras.main.shake(120, 0.004)
        for (let index = 0; index < 8; index += 1) {
          const spark = this.scene.add.rectangle(
            this.monster.root.x + Phaser.Math.Between(-12, 12),
            this.monster.root.y + Phaser.Math.Between(-12, 12),
            Phaser.Math.Between(3, 7),
            Phaser.Math.Between(3, 7),
            index % 2 === 0 ? 0xc75d52 : 0xd4bd88,
          ).setDepth(6)
          this.scene.tweens.add({
            targets: spark,
            x: spark.x + Phaser.Math.Between(-36, 36),
            y: spark.y + Phaser.Math.Between(-36, 36),
            alpha: 0,
            duration: 260,
            onComplete: () => spark.destroy(),
          })
        }
        if (this.destroyOnDefeat) this.monster.root.destroy()
        this.scene.events.emit(this.defeatedEvent)
        this.destroy()
        return
      }
    }
    if (
      Phaser.Math.Distance.Between(
        this.monster.root.x,
        this.monster.root.y,
        shot.start.x,
        shot.start.y,
      ) <= MONSTER_DETECTION_RADIUS_PX
    ) {
      this.monster.alerted = true
    }
  }

  private onShutdown(): void {
    this.destroy()
  }
}
