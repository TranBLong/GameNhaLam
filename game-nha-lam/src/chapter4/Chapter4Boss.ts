import Phaser from 'phaser'
import { audioManager } from '../AudioManager'
import type { MonsterSystem } from '../chapter1/MonsterSystem'
import type { PhoneSystem } from '../chapter1/PhoneSystem'
import { distanceToSegment } from '../chapter3/CombatGeometry'
import { Chapter4BossArena } from './Chapter4BossArena'
import { Chapter4BossVisuals } from './Chapter4BossVisuals'
import {
  BOSS_DETECTION_RADIUS_PX,
  CHAPTER4_HUGE_BOSS_HEAL_PER_SECOND,
  CHAPTER4_HUGE_BOSS_HEAL_SECONDS,
  CHAPTER4_HUGE_BOSS_LASER_CHARGE_SECONDS,
  CHAPTER4_HUGE_BOSS_LASER_WAVE_SECONDS,
  CHAPTER4_HUGE_BOSS_MAX_HP,
  CHAPTER4_HUGE_BOSS_SKILL_CHANCE_PERCENT,
  CHAPTER4_HUGE_BOSS_SKILL_COOLDOWN_SECONDS,
  CHAPTER4_HUGE_BOSS_SUMMON_COUNT,
  CHAPTER4_HUGE_BOSS_SUMMON_INTERVAL_SECONDS,
  CHAPTER4_HUGE_BOSS_WAVE_CHARGE_SECONDS,
  CHAPTER4_HUGE_BOSS_WAVE_MIND_GAIN_PERCENT,
  MONSTER_STUN_MIN_SECONDS,
} from '../config'

type Gunshot = { start: Phaser.Math.Vector2; end: Phaser.Math.Vector2; damage: number }
type Skill = 'wave' | 'laser' | 'summon' | 'heal' | 'pillars'

export class Chapter4Boss {
  private readonly visuals: Chapter4BossVisuals
  private readonly arena: Chapter4BossArena
  private hp = CHAPTER4_HUGE_BOSS_MAX_HP
  private active = false
  private ended = false
  private destroyed = false
  private skillCooldown = 0
  private skill?: Skill
  private timer = 0
  private stage = 0
  private interval = 0
  private healing = 0

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly player: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody,
    private readonly phone: PhoneSystem,
    private readonly monsters: MonsterSystem,
    private readonly onDefeated: () => void,
  ) {
    this.arena = new Chapter4BossArena(scene, player, (damage) => phone.takeDamage(damage))
    this.visuals = new Chapter4BossVisuals(scene)
    scene.events.on('gunshot', this.onGunshot, this)
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, this.destroy, this)
  }

  update(deltaSeconds: number): void {
    if (this.ended) return
    if (!this.active) {
      this.active = Phaser.Math.Distance.Between(
        this.player.x, this.player.y, this.visuals.body.x, this.visuals.body.y,
      ) <= BOSS_DETECTION_RADIUS_PX
      if (!this.active) return
      audioManager.playSfx('bossWarning', 1500)
    }
    if (!this.skill) {
      this.skillCooldown = Math.max(0, this.skillCooldown - deltaSeconds)
      if (this.skillCooldown === 0) this.beginSkill()
    } else {
      this.updateSkill(deltaSeconds)
    }
    this.visuals.update(this.hp)
  }

  get isDefeated(): boolean {
    return this.ended
  }

  destroy(): void {
    if (this.destroyed) return
    this.ended = true
    this.destroyed = true
    this.scene.events.off('gunshot', this.onGunshot, this)
    this.arena.clear()
    this.visuals.destroy()
  }

  private beginSkill(): void {
    const skills: Skill[] = ['wave', 'laser', 'summon', 'heal', 'pillars']
    const roll = Math.floor(Math.random() * 100)
    const index = Math.min(
      skills.length - 1,
      Math.floor(roll / (100 / CHAPTER4_HUGE_BOSS_SKILL_CHANCE_PERCENT)),
    )
    this.skill = skills[index]
    if (this.skill === 'wave') audioManager.playSfx('tinnitus', 1000)
    if (this.skill === 'laser') audioManager.playSfx('bossWarning', 1000)
    if (this.skill === 'summon') audioManager.playSfx('monsterAttack', 1200)
    if (this.skill === 'heal') audioManager.playSfx('heart', 1000)
    if (this.skill === 'pillars') audioManager.playSfx('vehicle', 1000)
    this.stage = 0
    this.interval = 0
    if (this.skill === 'wave') {
      this.timer = CHAPTER4_HUGE_BOSS_WAVE_CHARGE_SECONDS
      this.showNotice('Huge Boss đang tụ lực sóng âm!')
    } else if (this.skill === 'laser') {
      this.timer = CHAPTER4_HUGE_BOSS_LASER_CHARGE_SECONDS
      this.arena.drawLaserZones(0)
      this.showNotice('Tia tím: vùng tím nguy hiểm, vùng xanh an toàn')
    } else if (this.skill === 'summon') {
      this.timer = CHAPTER4_HUGE_BOSS_SUMMON_COUNT
      this.interval = CHAPTER4_HUGE_BOSS_SUMMON_INTERVAL_SECONDS
      this.showNotice('Huge Boss triệu hồi quái vật!')
    } else if (this.skill === 'heal') {
      this.timer = CHAPTER4_HUGE_BOSS_HEAL_SECONDS
      this.healing = 0
      this.showNotice('Huge Boss đang hồi máu!')
    } else {
      this.timer = CHAPTER4_HUGE_BOSS_SKILL_COOLDOWN_SECONDS
      this.showNotice('Huge Boss triệu hồi Thiên trụ!')
    }
  }

  private updateSkill(deltaSeconds: number): void {
    this.timer -= deltaSeconds
    if (this.skill === 'wave') {
      if (this.timer <= 0) {
        this.phone.receiveWaveAttack(CHAPTER4_HUGE_BOSS_WAVE_MIND_GAIN_PERCENT)
        this.monsters.applyStun(MONSTER_STUN_MIN_SECONDS, true)
        this.visuals.throwHeadphones(this.scene, this.player.x, this.player.y)
        this.finishSkill()
      }
    } else if (this.skill === 'laser') {
      this.updateLaser()
    } else if (this.skill === 'summon') {
      this.updateSummons(deltaSeconds)
    } else if (this.skill === 'heal') {
      this.updateHealing(deltaSeconds)
    } else if (this.skill === 'pillars' && this.timer <= 0) {
      this.arena.createPillars()
      this.finishSkill()
    }
  }

  private updateLaser(): void {
    if (this.stage === 0 && this.timer <= 0) {
      this.stage = 1
      this.timer = CHAPTER4_HUGE_BOSS_LASER_WAVE_SECONDS
      this.arena.damageIfInDanger(0)
      this.arena.drawLaserZones(1)
    } else if (this.stage === 1 && this.timer <= 0) {
      this.stage = 2
      this.timer = CHAPTER4_HUGE_BOSS_LASER_WAVE_SECONDS
      audioManager.playSfx('tinnitus', 800)
      this.arena.damageIfInDanger(1)
    } else if (this.stage === 2 && this.timer <= 0) {
      this.finishSkill()
    }
  }

  private updateSummons(deltaSeconds: number): void {
    this.interval -= deltaSeconds
    while (this.interval <= 0 && this.stage < CHAPTER4_HUGE_BOSS_SUMMON_COUNT) {
      this.stage += 1
      this.monsters.addMonster(
        this.visuals.body.x + Phaser.Math.Between(-BOSS_DETECTION_RADIUS_PX, BOSS_DETECTION_RADIUS_PX),
        this.visuals.body.y + Phaser.Math.Between(-BOSS_DETECTION_RADIUS_PX, BOSS_DETECTION_RADIUS_PX),
      )
      this.interval += CHAPTER4_HUGE_BOSS_SUMMON_INTERVAL_SECONDS
    }
    if (this.stage >= CHAPTER4_HUGE_BOSS_SUMMON_COUNT && this.timer <= 0) {
      this.finishSkill()
    }
  }

  private updateHealing(deltaSeconds: number): void {
    const healing = Math.min(
      CHAPTER4_HUGE_BOSS_HEAL_PER_SECOND * deltaSeconds,
      CHAPTER4_HUGE_BOSS_HEAL_PER_SECOND * CHAPTER4_HUGE_BOSS_HEAL_SECONDS - this.healing,
    )
    this.hp = Math.min(CHAPTER4_HUGE_BOSS_MAX_HP, this.hp + healing)
    this.healing += healing
    if (this.timer <= 0) this.finishSkill()
  }

  private onGunshot(shot: Gunshot): void {
    if (!this.active || this.ended) return
    this.arena.hitBy(shot)
    if (distanceToSegment(this.visuals.body.x, this.visuals.body.y, shot) > 68) return
    this.hp = Math.max(0, this.hp - shot.damage)
    audioManager.playSfx(this.hp === 0 ? 'bossDefeat' : 'hit', 180)
    if (this.hp === 0) {
      this.ended = true
      this.arena.clear()
      this.onDefeated()
      this.destroy()
    }
  }

  private finishSkill(): void {
    this.skill = undefined
    this.skillCooldown = CHAPTER4_HUGE_BOSS_SKILL_COOLDOWN_SECONDS
    this.showNotice('')
  }

  private showNotice(text: string): void {
    this.visuals.showNotice(text)
  }

}
