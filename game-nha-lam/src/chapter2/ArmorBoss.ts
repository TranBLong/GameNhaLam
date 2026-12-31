import Phaser from 'phaser'
import { audioManager } from '../AudioManager'
import type { PhoneSystem } from '../chapter1/PhoneSystem'
import { MonsterCombat } from '../chapter1/MonsterCombat'
import type { MonsterActor } from '../chapter1/MonsterCombat'
import { isBossPlayerDetected } from '../BossDetection'
import {
  ARMOR_BOSS_CHARGE_PREPARE_SECONDS,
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
  WEAKEST_WAVE_HP_MULTIPLIER,
} from '../config'
import { ArmorRecovery } from './ArmorRecovery'
import { ArmorRangedAttack } from './ArmorRangedAttack'

export class ArmorBoss {
  private readonly actor: MonsterActor
  private readonly combat: MonsterCombat
  private readonly spawnX: number
  private readonly armor = new ArmorRecovery()
  private readonly rangedAttack: ArmorRangedAttack
  private hp = ARMOR_BOSS_MAX_HP
  private activated = false
  private readonly label: Phaser.GameObjects.Text

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly player: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody,
    private readonly phone: PhoneSystem,
    onStun: (duration: number) => void,
  ) {
    this.spawnX = MAP_WIDTH - player.displayWidth * CHAPTER_EXIT_MARGIN_PLAYER_WIDTHS
    const warning = this.scene.add.circle(0, 0, MONSTER_WAVE_RANGE_PX, 0xa82fd1, 0.3)
      .setVisible(false)
    const body = this.scene.add.circle(0, 0, ARMOR_BOSS_HITBOX_RADIUS_PX, 0x7d8b94).setAlpha(0)
    const visual = this.scene.add.image(0, 0, 'armor-boss').setDepth(1)
    this.label = this.scene.add.text(0, 0, '', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#ffffff',
    }).setOrigin(0.5)
    const root = this.scene.add.container(this.spawnX, ROAD_Y, [warning, body, visual, this.label])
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
    this.rangedAttack = new ArmorRangedAttack(
      this.scene,
      this.player,
      () => new Phaser.Math.Vector2(this.actor.root.x, this.actor.root.y),
      (damage) => this.phone.takeDamage(damage),
    )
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
    return !this.activated && isBossPlayerDetected(this.actor.root, this.player)
  }

  get status(): string {
    if (!this.activated) return ''
    return `Armor: ${this.armor.value} (${this.armor.stateLabel}) | HP: ${this.hp} | ${this.rangedAttack.status}`
  }

  update(deltaSeconds: number): void {
    const playerDetected = isBossPlayerDetected(this.actor.root, this.player)
    if (!this.activated && playerDetected) {
      this.activated = true
      audioManager.playSfx('bossWarning', 1000)
    }
    if (!this.activated || this.actor.state === 'dead') return
    this.updateArmorRegen(deltaSeconds)
    if (this.actor.state !== 'wander') {
      this.combat.update(deltaSeconds)
      return
    }
    if (this.rangedAttack.update(deltaSeconds, playerDetected)) return
    if (!playerDetected) return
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
    const armorBefore = this.armor.value
    if (!this.armor.takeDamage(damage)) this.hp = Math.max(0, this.hp - damage)
    if (armorBefore > 0 && this.armor.value === 0) {
      audioManager.playSfx('monsterAttack', 1000)
    }
    this.updateLabel()
    return this.hp <= 0
  }

  private updateArmorRegen(deltaSeconds: number): void {
    if (this.armor.update(deltaSeconds)) this.updateLabel()
  }

  private updateLabel(): void {
    this.label.setText(`Giáp ${this.armor.value} | Máu ${this.hp}`)
  }

  private beginAttack(): void {
    const roll = Math.floor(Math.random() * PLAYER_MAX_MIND) + 1
    audioManager.playSfx('monsterAttack', 700)
    if (roll <= MONSTER_WAVE_CHANCE_PERCENT) {
      this.combat.startWaveCharge()
    } else if (roll <= MONSTER_WAVE_CHANCE_PERCENT + MONSTER_CHARGE_CHANCE_PERCENT) {
      this.combat.startChargePrepare(
        new Phaser.Math.Vector2(this.player.x, this.player.y),
        ARMOR_BOSS_CHARGE_PREPARE_SECONDS,
      )
    }
  }
}
