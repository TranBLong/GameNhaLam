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
  private readonly monsters: MonsterActor[]
  private readonly spaceKey: Phaser.Input.Keyboard.Key
  private readonly combats: MonsterCombat[]
  private stunRemaining = 0
  private spacePresses = 0

  constructor(
    scene: Phaser.Scene,
    private readonly player: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody,
    phone: PhoneSystem,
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
    this.monsters = spawnPositions.map(({ x, y }) => {
      const warning = scene.add.circle(0, 0, MONSTER_WAVE_RANGE_PX, 0xa82fd1, 0.3)
      warning.setVisible(false)
      // TODO: define the monster hitbox size in SPEC.md; this is temporary art.
      const body = scene.add.circle(0, 0, 20, 0x7d3445)
      const label = scene.add.text(0, 0, 'Quái', {
        fontFamily: 'monospace',
        fontSize: '14px',
        color: '#ffffff',
      }).setOrigin(0.5)
      const root = scene.add.container(x, y, [warning, body, label]).setDepth(3)
      const monster: MonsterActor = {
        root,
        body,
        warning,
        target: new Phaser.Math.Vector2(x, y),
        state: firstMonsterDefeated ? 'dead' : 'wander',
        hp: MONSTER_MAX_HP,
        timer: 0,
        alerted: false,
      }
      if (firstMonsterDefeated) root.destroy()
      return monster
    })
    this.combats = this.monsters.map((monster) =>
      new MonsterCombat(scene, player, phone, monster, (duration) => this.stun(duration)),
    )
  }

  get isPlayerStunned(): boolean {
    return this.stunRemaining > 0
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
  }

  private beginAttack(monster: MonsterActor): void {
    const roll = Math.floor(Math.random() * PLAYER_MAX_MIND) + 1
    if (roll <= MONSTER_WAVE_CHANCE_PERCENT) {
      this.combats[this.monsters.indexOf(monster)].startWaveCharge()
    } else if (roll <= MONSTER_WAVE_CHANCE_PERCENT + MONSTER_CHARGE_CHANCE_PERCENT) {
      this.combats[this.monsters.indexOf(monster)].startChargePrepare()
    }
  }
}
