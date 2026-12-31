import Phaser from 'phaser'
import { audioManager } from '../AudioManager'
import type { PhoneSystem } from './PhoneSystem'
import { MonsterCombat } from './MonsterCombat'
import type { MonsterActor } from './MonsterCombat'
import { isBossPlayerDetected } from '../BossDetection'
import {
  MAP_HEIGHT,
  MAP_WIDTH,
  MONSTER_CHARGE_CHANCE_PERCENT,
  MONSTER_DETECTION_RADIUS_PX,
  MONSTER_WAVE_CHANCE_PERCENT,
  MONSTER_WAVE_RANGE_PX,
  PLAYER_MAX_MIND,
  ROAD_Y,
  WEAKEST_MAX_HP,
  WEAKEST_SPEED_PX_PER_SECOND,
  WEAKEST_WAVE_HP_MULTIPLIER,
} from '../config'

export class WeakestBoss {
  private readonly boss: MonsterActor
  private readonly combat: MonsterCombat
  private readonly spawnX: number
  private activated = false

  constructor(
    scene: Phaser.Scene,
    private readonly player: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody,
    phone: PhoneSystem,
    onStun: (duration: number) => void,
  ) {
    this.spawnX = MAP_WIDTH - player.displayWidth * 2
    const warning = scene.add.circle(0, 0, MONSTER_WAVE_RANGE_PX, 0xa82fd1, 0.3)
    warning.setVisible(false)
    // TODO: define Weakest's hitbox size in SPEC.md; this is temporary art.
    const body = scene.add.circle(0, 0, 20, 0x9b273d).setAlpha(0)
    const visual = scene.add.image(0, 0, 'weakest').setDepth(1)
    const label = scene.add.text(0, 0, 'Weakest', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#ffffff',
    }).setOrigin(0.5)
    const root = scene.add.container(this.spawnX, ROAD_Y, [warning, body, visual, label]).setDepth(4)
    this.boss = {
      root,
      body,
      warning,
      target: new Phaser.Math.Vector2(this.spawnX, ROAD_Y),
      state: 'wander',
      hp: WEAKEST_MAX_HP,
      timer: 0,
      alerted: false,
    }
    this.combat = new MonsterCombat(
      scene,
      player,
      phone,
      this.boss,
      onStun,
      WEAKEST_MAX_HP,
      WEAKEST_WAVE_HP_MULTIPLIER,
      'boss-defeated',
      () => this.activated,
    )
  }

  get isEnteringBossArea(): boolean {
    return !this.activated && isBossPlayerDetected(this.boss.root, this.player)
  }

  get status(): string {
    if (!this.activated) return ''
    if (this.boss.state === 'dead') return 'Weakest đã bị hạ'
    if (this.boss.state === 'wave-charge') return 'Weakest tụ lực sóng âm!'
    if (this.boss.state === 'charge-prepare') return 'Weakest chuẩn bị đâm!'
    return 'Weakest đang truy đuổi'
  }

  update(deltaSeconds: number): void {
    const playerDetected = isBossPlayerDetected(this.boss.root, this.player)
    if (!this.activated && playerDetected) {
      this.activated = true
      audioManager.playSfx('bossWarning', 1000)
    }
    if (!this.activated || this.boss.state === 'dead') return
    if (this.boss.state !== 'wander') {
      this.combat.update(deltaSeconds)
      return
    }
    if (!playerDetected) return
    const direction = new Phaser.Math.Vector2(
      this.player.x - this.boss.root.x,
      this.player.y - this.boss.root.y,
    )
    if (direction.length() <= MONSTER_DETECTION_RADIUS_PX) {
      this.beginAttack()
      return
    }
    direction.normalize().scale(WEAKEST_SPEED_PX_PER_SECOND * deltaSeconds)
    this.boss.root.x = Phaser.Math.Clamp(this.boss.root.x + direction.x, 0, MAP_WIDTH)
    this.boss.root.y = Phaser.Math.Clamp(this.boss.root.y + direction.y, 0, MAP_HEIGHT)
  }

  private beginAttack(): void {
    const roll = Math.floor(Math.random() * PLAYER_MAX_MIND) + 1
    audioManager.playSfx('monsterAttack', 700)
    if (roll <= MONSTER_WAVE_CHANCE_PERCENT) {
      this.combat.startWaveCharge()
    } else if (roll <= MONSTER_WAVE_CHANCE_PERCENT + MONSTER_CHARGE_CHANCE_PERCENT) {
      this.combat.startChargePrepare()
    }
  }
}
