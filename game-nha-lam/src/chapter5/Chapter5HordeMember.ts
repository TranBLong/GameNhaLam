import Phaser from 'phaser'
import type { PhoneSystem } from '../chapter1/PhoneSystem'
import type { MonsterActor } from '../chapter1/MonsterCombat'
import { MonsterCombat } from '../chapter1/MonsterCombat'
import type { MonsterSystem } from '../chapter1/MonsterSystem'
import {
  CHAPTER5_OBSIDIAN_MAX_HP,
  CHAPTER5_OBSIDIAN_WAVE_HP_MULTIPLIER,
  MONSTER_HITBOX_RADIUS_PX,
  MONSTER_WAVE_RANGE_PX,
} from '../config'

export class Chapter5HordeMember {
  readonly actor: MonsterActor
  combat: MonsterCombat

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly player: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody,
    private readonly phone: PhoneSystem,
    private readonly stunSystem: MonsterSystem,
    readonly slot: number,
    x: number,
    y: number,
  ) {
    const warning = scene.add.circle(0, 0, MONSTER_WAVE_RANGE_PX, 0xa82fd1, 0.3)
      .setVisible(false)
    const body = scene.add.circle(0, 0, MONSTER_HITBOX_RADIUS_PX, 0x171719)
      .setStrokeStyle(3, 0x514b55)
      .setAlpha(0)
    const visual = scene.add.image(0, 0, 'obsidian-boss').setDepth(1).setScale(0.55)
    const label = scene.add.text(0, 0, 'Obsidian', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: '#e6e1e8',
    }).setOrigin(0.5)
    const root = scene.add.container(x, y, [warning, body, visual, label]).setDepth(3)
    this.actor = {
      root,
      body,
      warning,
      target: new Phaser.Math.Vector2(x, y),
      state: 'wander',
      hp: CHAPTER5_OBSIDIAN_MAX_HP,
      timer: 0,
      alerted: false,
    }
    this.combat = this.createCombat()
  }

  revive(position: Phaser.Math.Vector2): void {
    this.combat.destroy()
    this.actor.root.setPosition(position.x, position.y).setAlpha(1).setVisible(true)
    this.actor.body.setFillStyle(0x171719)
    this.actor.warning.setVisible(false)
    this.actor.target.copy(position)
    this.actor.state = 'wander'
    this.actor.hp = CHAPTER5_OBSIDIAN_MAX_HP
    this.actor.timer = 0
    this.actor.alerted = false
    this.combat = this.createCombat()
  }

  destroy(): void {
    this.combat.destroy()
    this.actor.root.destroy()
  }

  private createCombat(): MonsterCombat {
    return new MonsterCombat(
      this.scene,
      this.player,
      this.phone,
      this.actor,
      (duration) => this.stunSystem.applyStun(duration),
      CHAPTER5_OBSIDIAN_MAX_HP,
      CHAPTER5_OBSIDIAN_WAVE_HP_MULTIPLIER,
      'chapter5-obsidian-defeated',
      undefined,
      undefined,
      undefined,
      false,
    )
  }
}
