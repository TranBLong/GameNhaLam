import Phaser from 'phaser'
import type { PhoneSystem } from './PhoneSystem'
import { MonsterCombat } from './MonsterCombat'
import type { MonsterActor } from './MonsterCombat'
import {
  MAP_HEIGHT,
  MAP_WIDTH,
  MONSTER_CHARGE_CHANCE_PERCENT,
  MONSTER_DETECTION_RADIUS_PX,
  MONSTER_MAX_HP,
  MONSTER_STUN_ESCAPE_SPAM_COUNT,
  MONSTER_WALK_SPEED_PX_PER_SECOND,
  MONSTER_WAVE_CHANCE_PERCENT,
  MONSTER_WAVE_RANGE_PX,
  PLAYER_MAX_MIND,
  ROAD_Y,
} from '../config'

export class MonsterSystem {
  private readonly monster: MonsterActor
  private readonly spaceKey: Phaser.Input.Keyboard.Key
  private readonly combat: MonsterCombat
  private stunRemaining = 0
  private spacePresses = 0

  constructor(
    scene: Phaser.Scene,
    private readonly player: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody,
    phone: PhoneSystem,
    firstMonsterDefeated = false,
  ) {
    const keyboard = scene.input.keyboard
    if (!keyboard) {
      throw new Error('Keyboard input is unavailable')
    }
    this.spaceKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE)
    const warning = scene.add.circle(0, 0, MONSTER_WAVE_RANGE_PX, 0xa82fd1, 0.3)
    warning.setVisible(false)
    // TODO: define the monster hitbox size in SPEC.md; this is temporary art.
    const body = scene.add.circle(0, 0, 20, 0x7d3445)
    const label = scene.add.text(0, 0, 'Quái', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#ffffff',
    }).setOrigin(0.5)
    const root = scene.add.container(MAP_WIDTH / 2, ROAD_Y, [warning, body, label]).setDepth(3)
    this.monster = {
      root,
      body,
      warning,
      target: new Phaser.Math.Vector2(MAP_WIDTH / 2, ROAD_Y),
      state: firstMonsterDefeated ? 'dead' : 'wander',
      hp: MONSTER_MAX_HP,
      timer: 0,
      alerted: false,
    }
    this.combat = new MonsterCombat(scene, player, phone, this.monster, (duration) => this.stun(duration))
    if (firstMonsterDefeated) root.destroy()
  }

  get isPlayerStunned(): boolean {
    return this.stunRemaining > 0
  }

  get status(): string {
    if (this.isPlayerStunned) {
      return `Choáng: nhấn Space ${this.spacePresses}/${MONSTER_STUN_ESCAPE_SPAM_COUNT}`
    }
    if (this.monster.state === 'dead') return 'Quái đầu tiên: đã bị hạ'
    if (this.monster.state === 'wave-charge') {
      return 'Quái đang tụ lực sóng âm!'
    }
    if (this.monster.state === 'charge-prepare') {
      return 'Quái chuẩn bị đâm!'
    }
    return 'Quái thường đang lang thang'
  }

  update(deltaSeconds: number, vehicleMoving = false): void {
    this.updateStun(deltaSeconds)
    if (this.monster.state === 'dead') {
      return
    }
    if (this.monster.state === 'wander') {
      this.updateWander(deltaSeconds, vehicleMoving)
    } else {
      this.combat.update(deltaSeconds)
    }
  }

  private stun(duration: number): void {
    this.stunRemaining = duration
    this.spacePresses = 0
  }

  applyStun(duration: number): void { this.stun(duration) }

  private updateStun(deltaSeconds: number): void {
    if (!this.isPlayerStunned) {
      return
    }
    if (Phaser.Input.Keyboard.JustDown(this.spaceKey)) {
      this.spacePresses += 1
      if (this.spacePresses >= MONSTER_STUN_ESCAPE_SPAM_COUNT) {
        this.stunRemaining = 0
      }
    }
    this.stunRemaining = Math.max(0, this.stunRemaining - deltaSeconds)
  }

  private updateWander(deltaSeconds: number, vehicleMoving: boolean): void {
    const distance = Phaser.Math.Distance.Between(
      this.monster.root.x,
      this.monster.root.y,
      this.player.x,
      this.player.y,
    )
    if (
      distance <= MONSTER_DETECTION_RADIUS_PX &&
      (this.player.body.velocity.lengthSq() > 0 || vehicleMoving || this.monster.alerted)
    ) {
      this.monster.alerted = false
      this.beginAttack()
      return
    }
    const direction = this.monster.target.clone().subtract(this.monster.root)
    if (direction.length() <= this.monster.body.radius) {
      this.monster.target.set(
        Phaser.Math.Between(0, MAP_WIDTH),
        Phaser.Math.Between(0, MAP_HEIGHT),
      )
      return
    }
    direction.normalize().scale(MONSTER_WALK_SPEED_PX_PER_SECOND * deltaSeconds)
    this.monster.root.x += direction.x
    this.monster.root.y += direction.y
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
