import Phaser from 'phaser'
import { audioManager } from '../AudioManager'
import type { PhoneSystem } from '../chapter1/PhoneSystem'
import { isBossPlayerDetected } from '../BossDetection'
import { distanceToSegment, segmentIntersectsCircle } from './CombatGeometry'
import {
  BEAST_BOSS_MAX_HP, BEAST_BOSS_SPEED_PX_PER_SECOND, BEAST_CHARGE_CHANCE_PERCENT,
  BEAST_CHARGE_DISTANCE_PX, BEAST_CHARGE_PREPARE_SECONDS, BEAST_CHARGE_RECOVERY_SECONDS,
  BEAST_CHARGE_SPEED_PX_PER_SECOND, BEAST_WAVE_CHANCE_PERCENT, BEAST_WAVE_CHARGE_SECONDS,
  BEAST_WAVE_EFFECT_RADIUS_PX, BEAST_WAVE_RANGE_PX, BEAST_WAVE_RECOVERY_SECONDS,
  CHAPTER_EXIT_MARGIN_PLAYER_WIDTHS, MAP_HEIGHT, MAP_WIDTH, MONSTER_CHARGE_DAMAGE,
  MONSTER_STUN_BRAIN_GAIN_PERCENT, MONSTER_STUN_MAX_SECONDS, MONSTER_STUN_MIN_SECONDS,
  MONSTER_HITBOX_RADIUS_PX,   ROAD_Y,
} from '../config'

type BeastState = 'hunt' | 'charge-prepare' | 'charge' | 'charge-rest' | 'wave-charge' | 'wave-rest' | 'dead'
type Gunshot = { start: Phaser.Math.Vector2; end: Phaser.Math.Vector2; damage: number }

export class BeastBoss {
  private readonly root: Phaser.GameObjects.Container
  private readonly body: Phaser.GameObjects.Arc
  private readonly warning: Phaser.GameObjects.Arc
  private state: BeastState = 'hunt'
  private hp = BEAST_BOSS_MAX_HP
  private timer = 0
  private chargeRemaining = 0
  private chargeHit = false
  private chargeDirection = new Phaser.Math.Vector2()
  private activated = false

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly player: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody,
    private readonly phone: PhoneSystem,
    private readonly onStun: (duration: number) => void,
  ) {
    const warning = scene.add.circle(0, 0, BEAST_WAVE_EFFECT_RADIUS_PX, 0xa82fd1, 0.35)
      .setVisible(false)
    const body = scene.add.circle(0, 0, MONSTER_HITBOX_RADIUS_PX, 0x7d3445).setAlpha(0)
    const visual = scene.add.image(0, 0, 'beast-boss').setDepth(1)
    const label = scene.add.text(0, 0, 'Quái thú', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#ffffff',
    }).setOrigin(0.5)
    this.root = scene.add.container(
      MAP_WIDTH - player.displayWidth * CHAPTER_EXIT_MARGIN_PLAYER_WIDTHS,
      ROAD_Y,
      [warning, body, visual, label],
    ).setDepth(4)
    this.body = body
    this.warning = warning
    scene.events.on('gunshot', this.onGunshot, this)
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, this.onShutdown, this)
  }

  get isEnteringBossArea(): boolean {
    return !this.activated && isBossPlayerDetected(this.root, this.player)
  }

  get status(): string {
    if (!this.activated) return ''
    if (this.state === 'dead') return 'Quái thú đã bị hạ'
    if (this.state === 'charge-prepare') return 'Quái thú chuẩn bị lao!'
    if (this.state === 'charge') return 'Quái thú đang lao!'
    if (this.state === 'charge-rest') return `Quái thú nghỉ: ${this.hp} HP`
    if (this.state === 'wave-charge') return 'Quái thú tụ lực sóng âm!'
    return `Quái thú: ${this.hp} HP`
  }

  update(deltaSeconds: number): void {
    const playerDetected = isBossPlayerDetected(this.root, this.player)
    if (!this.activated && playerDetected) {
      this.activated = true
      audioManager.playSfx('monsterAttack', 1200)
    }
    if (!this.activated || this.state === 'dead') return
    if (this.state === 'charge-prepare') {
      this.updateTimer(deltaSeconds, () => this.beginCharge())
      return
    }
    if (this.state === 'charge') {
      this.updateCharge(deltaSeconds)
      return
    }
    if (this.state === 'wave-charge') {
      this.updateTimer(deltaSeconds, () => this.finishWave())
      return
    }
    if (this.state === 'charge-rest' || this.state === 'wave-rest') {
      this.updateTimer(deltaSeconds, () => { this.state = 'hunt' })
      return
    }
    if (!playerDetected) return
    const direction = new Phaser.Math.Vector2(
      this.player.x - this.root.x,
      this.player.y - this.root.y,
    )
    if (direction.length() <= Math.max(BEAST_CHARGE_DISTANCE_PX, BEAST_WAVE_RANGE_PX)) {
      this.beginAttack(direction)
      return
    }
    direction.normalize().scale(BEAST_BOSS_SPEED_PX_PER_SECOND * deltaSeconds)
    this.root.x = Phaser.Math.Clamp(this.root.x + direction.x, 0, MAP_WIDTH)
    this.root.y = Phaser.Math.Clamp(this.root.y + direction.y, 0, MAP_HEIGHT)
  }

  private beginAttack(direction: Phaser.Math.Vector2): void {
    const roll = Math.random() * 100
    if (roll < BEAST_CHARGE_CHANCE_PERCENT && direction.length() <= BEAST_CHARGE_DISTANCE_PX) {
      audioManager.playSfx('bossWarning', 800)
      this.state = 'charge-prepare'
      this.timer = BEAST_CHARGE_PREPARE_SECONDS
      this.chargeDirection = direction.normalize()
      return
    }
    if (
      roll < BEAST_CHARGE_CHANCE_PERCENT + BEAST_WAVE_CHANCE_PERCENT &&
      direction.length() <= BEAST_WAVE_RANGE_PX
    ) {
      this.state = 'wave-charge'
      this.timer = BEAST_WAVE_CHARGE_SECONDS
      this.warning.setRadius(BEAST_WAVE_EFFECT_RADIUS_PX).setVisible(true)
    } else {
      this.state = 'hunt'
    }
  }

  private beginCharge(): void {
    audioManager.playSfx('monsterWalk', 1000)
    this.state = 'charge'
    this.chargeRemaining = BEAST_CHARGE_DISTANCE_PX
    this.chargeHit = false
    this.body.setFillStyle(0xd13e62)
  }

  private updateCharge(deltaSeconds: number): void {
    const distance = Math.min(
      this.chargeRemaining,
      BEAST_CHARGE_SPEED_PX_PER_SECOND * deltaSeconds,
    )
    const start = new Phaser.Math.Vector2(this.root.x, this.root.y)
    this.root.x = Phaser.Math.Clamp(
      this.root.x + this.chargeDirection.x * distance, 0, MAP_WIDTH,
    )
    this.root.y = Phaser.Math.Clamp(
      this.root.y + this.chargeDirection.y * distance, 0, MAP_HEIGHT,
    )
    this.chargeRemaining -= distance
    if (
      !this.chargeHit &&
      distanceToSegment(
        this.player.x,
        this.player.y,
        start,
        new Phaser.Math.Vector2(this.root.x, this.root.y),
      ) <= this.body.radius + this.player.displayWidth / 2
    ) {
      this.chargeHit = true
      this.phone.takeDamage(MONSTER_CHARGE_DAMAGE)
    }
    if (this.chargeRemaining <= 0) {
      this.body.setFillStyle(0x7d3445)
      this.state = 'charge-rest'
      this.timer = BEAST_CHARGE_RECOVERY_SECONDS
    }
  }

  private finishWave(): void {
    audioManager.playSfx('wave', 700)
    this.warning.setVisible(false)
    if (
      Phaser.Math.Distance.Between(
        this.root.x, this.root.y, this.player.x, this.player.y,
      ) <= BEAST_WAVE_EFFECT_RADIUS_PX
    ) {
      this.phone.receiveWaveAttack(MONSTER_STUN_BRAIN_GAIN_PERCENT)
      this.onStun(Phaser.Math.FloatBetween(MONSTER_STUN_MIN_SECONDS, MONSTER_STUN_MAX_SECONDS))
    }
    this.state = 'wave-rest'
    this.timer = BEAST_WAVE_RECOVERY_SECONDS
  }

  private updateTimer(deltaSeconds: number, done: () => void): void {
    this.timer -= deltaSeconds
    if (this.timer <= 0) done()
  }

  private onGunshot(shot: Gunshot): void {
    if (
      this.state !== 'charge-rest' ||
      !segmentIntersectsCircle(
        this.root.x, this.root.y, this.body.radius, shot.start, shot.end,
      )
    ) return
    this.hp -= shot.damage
    if (this.hp > 0) return
    this.state = 'dead'
    audioManager.playSfx('bossDefeat', 1200)
    this.root.destroy()
    this.scene.events.emit('beast-defeated')
  }

  private onShutdown(): void {
    this.scene.events.off('gunshot', this.onGunshot, this)
  }
}
