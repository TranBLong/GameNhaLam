import Phaser from 'phaser'
import type { PhoneSystem } from '../chapter1/PhoneSystem'
import { MonsterCombat } from '../chapter1/MonsterCombat'
import type { MonsterActor } from '../chapter1/MonsterCombat'
import {
  ARMOR_BOSS_ARMOR,
  ARMOR_BOSS_HITBOX_RADIUS_PX,
  ARMOR_BOSS_MAX_HP,
  ARMOR_BOSS_SPEED_PX_PER_SECOND,
  ARMOR_BOSS_STUN_SECONDS,
  CHAPTER_EXIT_MARGIN_PLAYER_WIDTHS,
  MAP_HEIGHT,
  MAP_WIDTH,
  MONSTER_CHARGE_CHANCE_PERCENT,
  MONSTER_DETECTION_RADIUS_PX,
  MONSTER_WAVE_CHANCE_PERCENT,
  MONSTER_WAVE_RANGE_PX,
  PLAYER_MAX_MIND,
  ROAD_Y,
  WEAKEST_AGGRO_RADIUS_PX,
  WEAKEST_WAVE_HP_MULTIPLIER,
} from '../config'

export class ArmorBoss {
  private readonly actor: MonsterActor
  private readonly combat: MonsterCombat
  private readonly spawnX: number
  private armor = ARMOR_BOSS_ARMOR
  private hp = ARMOR_BOSS_MAX_HP
  private activated = false
  private readonly label: Phaser.GameObjects.Text

  constructor(
    scene: Phaser.Scene,
    private readonly player: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody,
    phone: PhoneSystem,
    onStun: (duration: number) => void,
  ) {
    this.spawnX = MAP_WIDTH - player.displayWidth * CHAPTER_EXIT_MARGIN_PLAYER_WIDTHS
    const warning = scene.add.circle(0, 0, MONSTER_WAVE_RANGE_PX, 0xa82fd1, 0.3)
      .setVisible(false)
    const body = scene.add.circle(0, 0, ARMOR_BOSS_HITBOX_RADIUS_PX, 0x7d8b94)
    this.label = scene.add.text(0, 0, '', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#ffffff',
    }).setOrigin(0.5)
    const root = scene.add.container(this.spawnX, ROAD_Y, [warning, body, this.label])
      .setDepth(4)
    this.actor = {
      root,
      body,
      warning,
      target: new Phaser.Math.Vector2(this.spawnX, ROAD_Y),
      state: 'wander',
      hp: ARMOR_BOSS_MAX_HP,
      timer: 0,
      alerted: false,
    }
    this.updateLabel()
    this.combat = new MonsterCombat(
      scene,
      player,
      phone,
      this.actor,
      onStun,
      ARMOR_BOSS_MAX_HP,
      WEAKEST_WAVE_HP_MULTIPLIER,
      'boss-defeated',
      () => this.activated,
      (damage) => this.takeDamage(damage),
      ARMOR_BOSS_STUN_SECONDS,
    )
  }

  get isEnteringBossArea(): boolean {
    return !this.activated &&
      this.player.x >= this.spawnX - WEAKEST_AGGRO_RADIUS_PX
  }

  get status(): string {
    if (!this.activated) return ''
    return `Armor: ${this.armor} | HP: ${this.hp}`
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
    direction.normalize().scale(ARMOR_BOSS_SPEED_PX_PER_SECOND * deltaSeconds)
    this.actor.root.x = Phaser.Math.Clamp(this.actor.root.x + direction.x, 0, MAP_WIDTH)
    this.actor.root.y = Phaser.Math.Clamp(this.actor.root.y + direction.y, 0, MAP_HEIGHT)
  }

  private takeDamage(damage: number): boolean {
    // TODO: add armor regeneration after the post-playtest rate is specified.
    if (this.armor > 0) {
      this.armor = Math.max(0, this.armor - damage)
    } else {
      this.hp = Math.max(0, this.hp - damage)
    }
    this.updateLabel()
    return this.hp <= 0
  }

  private updateLabel(): void {
    this.label.setText(`Giáp ${this.armor} | Máu ${this.hp}`)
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
