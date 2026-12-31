import Phaser from 'phaser'
import { audioManager } from '../AudioManager'
import type { PhoneSystem } from '../chapter1/PhoneSystem'
import type { MonsterSystem } from '../chapter1/MonsterSystem'
import {
  CHAPTER5_HORDE_MAX_ACTIVE,
  CHAPTER5_OBSIDIAN_SPEED_KM_PER_HOUR,
  MAP_HEIGHT,
  MAP_WIDTH,
  MONSTER_CHARGE_CHANCE_PERCENT,
  MONSTER_DETECTION_RADIUS_PX,
  MONSTER_HITBOX_RADIUS_PX,
  MONSTER_WAVE_CHANCE_PERCENT,
  MONSTER_WAVE_RANGE_PX,
  PLAYER_MAX_MIND,
  WEAKEST_SPEED_KM_PER_HOUR,
  WEAKEST_SPEED_PX_PER_SECOND,
} from '../config'
import { Chapter5HordeMember } from './Chapter5HordeMember'

const OBSIDIAN_SPEED =
  (WEAKEST_SPEED_PX_PER_SECOND / WEAKEST_SPEED_KM_PER_HOUR) *
  CHAPTER5_OBSIDIAN_SPEED_KM_PER_HOUR

export class Chapter5Horde {
  private readonly members: Chapter5HordeMember[] = []
  private stopped = false

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly player: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody,
    phone: PhoneSystem,
    stunSystem: MonsterSystem,
  ) {
    for (let slot = 0; slot < CHAPTER5_HORDE_MAX_ACTIVE; slot += 1) {
      const radius = MONSTER_WAVE_RANGE_PX * 2 +
        (slot % 3) * (MONSTER_DETECTION_RADIUS_PX / 2)
      this.members.push(this.createMember(slot, radius, phone, stunSystem))
    }
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, this.destroy, this)
  }

  update(deltaSeconds: number): void {
    if (this.stopped) return
    this.members.forEach((member) => {
      if (member.actor.state === 'dead') {
        member.revive(this.spawnPosition(member.slot, MONSTER_WAVE_RANGE_PX * 2))
      }
      if (member.actor.state === 'wander') {
        this.approach(member, deltaSeconds)
        const distance = Phaser.Math.Distance.Between(
          member.actor.root.x,
          member.actor.root.y,
          this.player.x,
          this.player.y,
        )
        if (distance <= MONSTER_DETECTION_RADIUS_PX + this.player.displayWidth / 2) {
          this.beginAttack(member)
        }
      } else {
        member.combat.update(deltaSeconds)
      }
    })
    this.blockPlayer()
  }

  retreat(onComplete: () => void): void {
    if (this.stopped) return
    audioManager.playSfx('tinnitus', 1000)
    this.stopped = true
    let remaining = this.members.length
    if (remaining === 0) {
      onComplete()
      return
    }
    this.members.forEach((member) => {
      member.combat.destroy()
      member.actor.warning.setVisible(false)
      const direction = new Phaser.Math.Vector2(
        member.actor.root.x - this.player.x,
        member.actor.root.y - this.player.y,
      ).normalize()
      this.scene.tweens.add({
        targets: member.actor.root,
        x: member.actor.root.x + direction.x * MONSTER_WAVE_RANGE_PX * 2,
        y: member.actor.root.y + direction.y * MONSTER_WAVE_RANGE_PX * 2,
        alpha: 0,
        duration: 1200,
        onComplete: () => {
          member.actor.root.destroy()
          remaining -= 1
          if (remaining === 0) onComplete()
        },
      })
    })
  }

  destroy(): void {
    this.scene.events.off(Phaser.Scenes.Events.SHUTDOWN, this.destroy, this)
    this.stopped = true
    this.members.forEach((member) => {
      this.scene.tweens.killTweensOf(member.actor.root)
      member.destroy()
    })
    this.members.length = 0
  }

  private createMember(
    slot: number,
    radius: number,
    phone: PhoneSystem,
    stunSystem: MonsterSystem,
  ): Chapter5HordeMember {
    const position = this.spawnPosition(slot, radius)
    return new Chapter5HordeMember(
      this.scene, this.player, phone, stunSystem, slot, position.x, position.y,
    )
  }

  private spawnPosition(slot: number, radius: number): Phaser.Math.Vector2 {
    const angle = (Math.PI * 2 * slot) / CHAPTER5_HORDE_MAX_ACTIVE
    return new Phaser.Math.Vector2(
      Phaser.Math.Clamp(
        this.player.x + Math.cos(angle) * radius,
        MONSTER_HITBOX_RADIUS_PX,
        MAP_WIDTH - MONSTER_HITBOX_RADIUS_PX,
      ),
      Phaser.Math.Clamp(
        this.player.y + Math.sin(angle) * radius,
        MONSTER_HITBOX_RADIUS_PX,
        MAP_HEIGHT - MONSTER_HITBOX_RADIUS_PX,
      ),
    )
  }

  private approach(member: Chapter5HordeMember, deltaSeconds: number): void {
    const direction = new Phaser.Math.Vector2(
      this.player.x - member.actor.root.x,
      this.player.y - member.actor.root.y,
    )
    if (direction.lengthSq() > 0) direction.normalize()
    this.members.forEach((other) => {
      if (other === member || other.actor.state === 'dead') return
      const away = new Phaser.Math.Vector2(
        member.actor.root.x - other.actor.root.x,
        member.actor.root.y - other.actor.root.y,
      )
      const distance = away.length()
      if (distance > 0 && distance < MONSTER_HITBOX_RADIUS_PX * 2) {
        direction.add(away.normalize().scale(
          (MONSTER_HITBOX_RADIUS_PX * 2 - distance) /
            (MONSTER_HITBOX_RADIUS_PX * 2),
        ))
      }
    })
    if (direction.lengthSq() === 0) return
    direction.normalize().scale(OBSIDIAN_SPEED * deltaSeconds)
    audioManager.playSfx('monsterWalk', 1400, 0.28)
    member.actor.root.x = Phaser.Math.Clamp(member.actor.root.x + direction.x, 0, MAP_WIDTH)
    member.actor.root.y = Phaser.Math.Clamp(member.actor.root.y + direction.y, 0, MAP_HEIGHT)
  }

  private beginAttack(member: Chapter5HordeMember): void {
    const roll = Math.floor(Math.random() * PLAYER_MAX_MIND) + 1
    audioManager.playSfx('monsterAttack', 900, 0.45)
    if (roll <= MONSTER_WAVE_CHANCE_PERCENT) member.combat.startWaveCharge()
    else if (roll <= MONSTER_WAVE_CHANCE_PERCENT + MONSTER_CHARGE_CHANCE_PERCENT) {
      member.combat.startChargePrepare()
    }
  }

  private blockPlayer(): void {
    const minimumDistance = MONSTER_HITBOX_RADIUS_PX + this.player.displayWidth / 2
    this.members.forEach(({ actor }) => {
      if (actor.state === 'dead') return
      const away = new Phaser.Math.Vector2(
        this.player.x - actor.root.x,
        this.player.y - actor.root.y,
      )
      const distance = away.length()
      if (distance === 0 || distance >= minimumDistance) return
      away.normalize().scale(minimumDistance - distance)
      this.player.setPosition(
        Phaser.Math.Clamp(this.player.x + away.x, 0, MAP_WIDTH),
        Phaser.Math.Clamp(this.player.y + away.y, 0, MAP_HEIGHT),
      )
    })
  }
}
