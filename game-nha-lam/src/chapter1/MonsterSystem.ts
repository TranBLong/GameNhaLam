import Phaser from 'phaser'
import { audioManager } from '../AudioManager'
import type { PhoneSystem } from './PhoneSystem'
import { MonsterCombat } from './MonsterCombat'
import type { MonsterActor } from './MonsterCombat'
import {
  MAP_HEIGHT,
  MAP_WIDTH,
  MONSTER_CHARGE_CHANCE_PERCENT,
  MONSTER_DETECTION_RADIUS_PX,
  MONSTER_HITBOX_RADIUS_PX,
  MONSTER_MAX_HP,
  MONSTER_STUN_ESCAPE_SPAM_COUNT,
  MONSTER_WALK_SPEED_PX_PER_SECOND,
  MONSTER_WAVE_CHANCE_PERCENT,
  MONSTER_WAVE_RANGE_PX,
  PLAYER_MAX_MIND,
  ROAD_Y,
} from '../config'

export class MonsterSystem {
  private readonly monsters: MonsterActor[]
  private readonly spaceKey: Phaser.Input.Keyboard.Key
  private readonly combats: MonsterCombat[]
  private stunRemaining = 0
  private spacePresses = 0
  private requiresSpaceToEscape = false

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly player: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody,
    private readonly phone: PhoneSystem,
    firstMonsterDefeated = false,
    spawnPositions: ReadonlyArray<{ x: number; y: number }> = [
      { x: MAP_WIDTH / 2, y: ROAD_Y },
    ],
  ) {
    const keyboard = scene.input.keyboard
    if (!keyboard) {
      throw new Error('Keyboard input is unavailable')
    }
    this.spaceKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE)
    this.monsters = []
    this.combats = []
    spawnPositions.forEach(({ x, y }) => this.addMonster(x, y, firstMonsterDefeated))
  }

  get isPlayerStunned(): boolean {
    return this.stunRemaining > 0 || this.requiresSpaceToEscape
  }

  get status(): string {
    if (this.isPlayerStunned) {
      return `Choáng: nhấn Space ${this.spacePresses}/${MONSTER_STUN_ESCAPE_SPAM_COUNT}`
    }
    const active = this.monsters.find((monster) => monster.state !== 'dead')
    if (!active) {
      return this.monsters.length === 1
        ? 'Quái đầu tiên: đã bị hạ'
        : 'Quái thường: đã bị hạ'
    }
    if (active.state === 'wave-charge') {
      return 'Quái đang tụ lực sóng âm!'
    }
    if (active.state === 'charge-prepare') {
      return 'Quái chuẩn bị đâm!'
    }
    return this.monsters.length === 1
      ? 'Quái thường đang lang thang'
      : `Quái thường: ${this.monsters.filter((monster) => monster.state !== 'dead').length} còn lại`
  }

  update(deltaSeconds: number, vehicleMoving = false): void {
    this.updateStun(deltaSeconds)
    this.monsters.forEach((monster, index) => {
      if (monster.state === 'dead') return
      if (monster.state === 'wander') this.updateWander(monster, deltaSeconds, vehicleMoving)
      else this.combats[index].update(deltaSeconds)
    })
  }

  private stun(duration: number, requireSpace = false): void {
    if (this.requiresSpaceToEscape && !requireSpace) return
    this.stunRemaining = duration
    this.spacePresses = 0
    this.requiresSpaceToEscape = requireSpace
  }

  applyStun(duration: number, requireSpace = false): void {
    this.stun(duration, requireSpace)
  }

  addMonster(x: number, y: number, defeated = false, startY = y): void {
    const warning = this.scene.add.circle(0, 0, MONSTER_WAVE_RANGE_PX, 0xa82fd1, 0.3)
      .setVisible(false)
    const body = this.scene.add.circle(0, 0, MONSTER_HITBOX_RADIUS_PX, 0x7d3445)
      .setAlpha(0)
    const visual = this.scene.add.image(0, 0, 'monster').setDepth(1)
    const label = this.scene.add.text(0, 0, 'Quái', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#ffffff',
    }).setOrigin(0.5)
    const root = this.scene.add.container(x, startY, [warning, body, visual, label]).setDepth(3)
    const monster: MonsterActor = {
      root,
      body,
      warning,
      target: new Phaser.Math.Vector2(x, y),
      state: defeated ? 'dead' : 'wander',
      hp: MONSTER_MAX_HP,
      timer: 0,
      alerted: false,
    }
    this.monsters.push(monster)
    if (defeated) root.destroy()
    else if (startY !== y) {
      this.scene.tweens.add({ targets: root, y, duration: 700, ease: 'Quad.easeIn' })
    }
    this.combats.push(new MonsterCombat(
      this.scene,
      this.player,
      this.phone,
      monster,
      (duration) => this.stun(duration),
    ))
  }

  clear(): void {
    this.stunRemaining = 0
    this.requiresSpaceToEscape = false
    this.monsters.forEach((monster, index) => {
      monster.state = 'dead'
      this.scene.tweens.killTweensOf(monster.root)
      monster.root.destroy()
      this.combats[index].destroy()
    })
    this.monsters.length = 0
    this.combats.length = 0
  }

  private updateStun(deltaSeconds: number): void {
    if (!this.isPlayerStunned) {
      return
    }
    if (Phaser.Input.Keyboard.JustDown(this.spaceKey)) {
      this.spacePresses += 1
      if (this.spacePresses >= MONSTER_STUN_ESCAPE_SPAM_COUNT) {
        this.stunRemaining = 0
        this.requiresSpaceToEscape = false
      }
    }
    if (!this.requiresSpaceToEscape) {
      this.stunRemaining = Math.max(0, this.stunRemaining - deltaSeconds)
    }
  }

  private updateWander(
    monster: MonsterActor,
    deltaSeconds: number,
    vehicleMoving: boolean,
  ): void {
    const distance = Phaser.Math.Distance.Between(
      monster.root.x,
      monster.root.y,
      this.player.x,
      this.player.y,
    )
    if (
      distance <= MONSTER_DETECTION_RADIUS_PX &&
      (this.player.body.velocity.lengthSq() > 0 || vehicleMoving || monster.alerted)
    ) {
      monster.alerted = false
      audioManager.playSfx('monsterAttack', 1500, 0.6)
      this.beginAttack(monster)
      return
    }
    const direction = monster.target.clone().subtract(monster.root)
    if (direction.length() <= monster.body.radius) {
      monster.target.set(
        Phaser.Math.Between(0, MAP_WIDTH),
        Phaser.Math.Between(0, MAP_HEIGHT),
      )
      return
    }
    direction.normalize().scale(MONSTER_WALK_SPEED_PX_PER_SECOND * deltaSeconds)
    monster.root.x += direction.x
    monster.root.y += direction.y
    audioManager.playSfx('monsterWalk', 900, 0.45)
  }

  private beginAttack(monster: MonsterActor): void {
    const roll = Math.floor(Math.random() * PLAYER_MAX_MIND) + 1
    if (roll <= MONSTER_WAVE_CHANCE_PERCENT) {
      audioManager.playSfx('bossWarning', 500)
      this.combats[this.monsters.indexOf(monster)].startWaveCharge()
    } else if (roll <= MONSTER_WAVE_CHANCE_PERCENT + MONSTER_CHARGE_CHANCE_PERCENT) {
      audioManager.playSfx('monsterAttack', 500)
      this.combats[this.monsters.indexOf(monster)].startChargePrepare()
    }
  }
}
