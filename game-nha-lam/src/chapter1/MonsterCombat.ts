import Phaser from 'phaser'
import type { PhoneSystem } from './PhoneSystem'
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
      this.distanceToSegment(this.monster.root, shot.start, shot.end) <= this.monster.body.radius
    ) {
      const defeated = this.applyDamage
        ? this.applyDamage(shot.damage)
        : (this.monster.hp -= shot.damage) <= 0
      if (defeated) {
        this.monster.state = 'dead'
        this.monster.root.destroy()
        this.scene.events.emit(this.defeatedEvent)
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

  private distanceToSegment(
    point: Phaser.GameObjects.Container,
    start: Phaser.Math.Vector2,
    end: Phaser.Math.Vector2,
  ): number {
    const segment = end.clone().subtract(start)
    const lengthSq = segment.lengthSq()
    const projection = lengthSq === 0
      ? 0
      : Phaser.Math.Clamp(
          ((point.x - start.x) * segment.x + (point.y - start.y) * segment.y) / lengthSq,
          0,
          1,
        )
    return Phaser.Math.Distance.Between(
      point.x,
      point.y,
      start.x + projection * segment.x,
      start.y + projection * segment.y,
    )
  }

  private onShutdown(): void {
    this.scene.events.off('gunshot', this.onGunshot, this)
  }
}
