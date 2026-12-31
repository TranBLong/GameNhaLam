import Phaser from 'phaser'
import type { PhoneSystem } from '../chapter1/PhoneSystem'
import { MonsterCombat } from '../chapter1/MonsterCombat'
import type { MonsterActor } from '../chapter1/MonsterCombat'
import {
  CHAPTER_EXIT_MARGIN_PLAYER_WIDTHS,
  MAP_HEIGHT,
  MAP_WIDTH,
  MONSTER_CHARGE_CHANCE_PERCENT,
  MONSTER_DETECTION_RADIUS_PX,
  MONSTER_HITBOX_RADIUS_PX,
  MONSTER_MAX_HP,
  MONSTER_WALK_SPEED_PX_PER_SECOND,
  MONSTER_WAVE_CHANCE_PERCENT,
  MONSTER_WAVE_HP_MULTIPLIER,
  MONSTER_WAVE_RANGE_PX,
  PLAYER_MAX_MIND,
  ROAD_Y,
  WEAKEST_AGGRO_RADIUS_PX,
} from '../config'

export class BeastBoss {
  private readonly actor: MonsterActor
  private readonly combat: MonsterCombat
  private readonly spawnX: number
  private activated = false

  constructor(
    scene: Phaser.Scene,
    private readonly player: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody,
    phone: PhoneSystem,
    onStun: (duration: number) => void,
  ) {
    // TODO: SPEC does not give the Beast spawn; reuse the map-end boss placement.
    this.spawnX = MAP_WIDTH - player.displayWidth * CHAPTER_EXIT_MARGIN_PLAYER_WIDTHS
    const warning = scene.add.circle(0, 0, MONSTER_WAVE_RANGE_PX, 0xa82fd1, 0.3)
      .setVisible(false)
    const body = scene.add.circle(0, 0, MONSTER_HITBOX_RADIUS_PX, 0x7d3445)
    const label = scene.add.text(0, 0, 'Quái thú', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#ffffff',
    }).setOrigin(0.5)
    const root = scene.add.container(this.spawnX, ROAD_Y, [warning, body, label]).setDepth(4)
    this.actor = {
      root,
      body,
      warning,
      target: new Phaser.Math.Vector2(this.spawnX, ROAD_Y),
      state: 'wander',
      hp: MONSTER_MAX_HP,
      timer: 0,
      alerted: false,
    }
    // TODO: Beast boss health and attacks are not specified; reuse standard monster combat.
    this.combat = new MonsterCombat(
      scene,
      player,
      phone,
      this.actor,
      onStun,
      MONSTER_MAX_HP,
      MONSTER_WAVE_HP_MULTIPLIER,
      'beast-defeated',
      () => this.activated,
    )
  }

  get isEnteringBossArea(): boolean {
    return !this.activated &&
      this.player.x >= this.spawnX - WEAKEST_AGGRO_RADIUS_PX
  }

  get status(): string {
    if (!this.activated) return ''
    if (this.actor.state === 'dead') return 'Quái thú đã bị hạ'
    if (this.actor.state === 'wave-charge') return 'Quái thú đang tụ lực sóng âm!'
    if (this.actor.state === 'charge-prepare') return 'Quái thú chuẩn bị đâm!'
    return `Quái thú: ${this.actor.hp} HP`
  }

  update(deltaSeconds: number): void {
    if (!this.activated && this.isEnteringBossArea) this.activated = true
    if (!this.activated || this.actor.state === 'dead') return
    if (this.actor.state !== 'wander') {
      this.combat.update(deltaSeconds)
      return
    }
    const direction = new Phaser.Math.Vector2(
      this.player.x - this.actor.root.x,
      this.player.y - this.actor.root.y,
    )
    if (direction.length() <= MONSTER_DETECTION_RADIUS_PX) {
      this.beginAttack()
      return
    }
    direction.normalize().scale(MONSTER_WALK_SPEED_PX_PER_SECOND * deltaSeconds)
    this.actor.root.x = Phaser.Math.Clamp(this.actor.root.x + direction.x, 0, MAP_WIDTH)
    this.actor.root.y = Phaser.Math.Clamp(this.actor.root.y + direction.y, 0, MAP_HEIGHT)
  }

  private beginAttack(): void {
    const roll = Math.floor(Math.random() * PLAYER_MAX_MIND) + 1
    if (roll <= MONSTER_WAVE_CHANCE_PERCENT) {
      this.combat.startWaveCharge()
    } else if (roll <= MONSTER_WAVE_CHANCE_PERCENT + MONSTER_CHARGE_CHANCE_PERCENT) {
      this.combat.startChargePrepare()
    }
  }
}
