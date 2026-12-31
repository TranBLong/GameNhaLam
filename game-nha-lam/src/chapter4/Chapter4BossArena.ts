import Phaser from 'phaser'
import { distanceToSegment } from '../chapter3/CombatGeometry'
import {
  CHAPTER4_HUGE_BOSS_LASER_DAMAGE,
  CHAPTER4_HUGE_BOSS_PILLAR_HP,
  GAME_WIDTH,
  MAP_HEIGHT,
  MAP_WIDTH,
} from '../config'

type Gunshot = { start: Phaser.Math.Vector2; end: Phaser.Math.Vector2; damage: number }

export class Chapter4BossArena {
  private readonly effects: Phaser.GameObjects.GameObject[] = []
  private readonly pillars: {
    body: Phaser.GameObjects.Rectangle
    hp: number
    collider: Phaser.Physics.Arcade.Collider
  }[] = []

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly player: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody,
    private readonly onLaserHit: (damage: number) => void,
  ) {}

  drawLaserZones(wave: number): void {
    this.clearEffects()
    const danger = wave === 0 ? [0, 1, 2] : [3, 4]
    const zones = [
      [MAP_WIDTH / 2, MAP_HEIGHT / 2, MAP_WIDTH / 3, MAP_HEIGHT / 3],
      [MAP_WIDTH / 2, MAP_HEIGHT / 6, MAP_WIDTH / 3, MAP_HEIGHT / 3],
      [MAP_WIDTH / 2, MAP_HEIGHT * 5 / 6, MAP_WIDTH / 3, MAP_HEIGHT / 3],
      [MAP_WIDTH / 6, MAP_HEIGHT / 2, MAP_WIDTH / 3, MAP_HEIGHT],
      [MAP_WIDTH * 5 / 6, MAP_HEIGHT / 2, MAP_WIDTH / 3, MAP_HEIGHT],
    ]
    zones.forEach(([x, y, width, height], index) => {
      const zone = this.scene.add.rectangle(
        x, y, width, height, danger.includes(index) ? 0xc13df2 : 0x43b981, 0.26,
      ).setDepth(30)
      this.effects.push(zone)
      this.scene.tweens.add({ targets: zone, alpha: 0.72, duration: 300, yoyo: true, repeat: -1 })
    })
    const mapZones = [
      [GAME_WIDTH - 132, 150, 'Giữa'],
      [GAME_WIDTH - 132, 108, 'Trên'],
      [GAME_WIDTH - 132, 192, 'Dưới'],
      [GAME_WIDTH - 174, 150, 'Trái'],
      [GAME_WIDTH - 90, 150, 'Phải'],
    ] as const
    mapZones.forEach(([x, y, name], index) => {
      const safe = !danger.includes(index)
      this.effects.push(this.scene.add.rectangle(
        x, y, 40, 38, safe ? 0x43b981 : 0xc13df2, 0.8,
      ).setScrollFactor(0).setDepth(45))
      this.effects.push(this.scene.add.text(x, y, name, {
        fontFamily: 'monospace', fontSize: '9px', color: '#ffffff', align: 'center',
      }).setOrigin(0.5).setScrollFactor(0).setDepth(46))
    })
  }

  damageIfInDanger(wave: number): void {
    const center = Math.abs(this.player.x - MAP_WIDTH / 2) < MAP_WIDTH / 6 &&
      Math.abs(this.player.y - MAP_HEIGHT / 2) < MAP_HEIGHT / 6
    const top = Math.abs(this.player.x - MAP_WIDTH / 2) < MAP_WIDTH / 6 &&
      this.player.y < MAP_HEIGHT / 3
    const bottom = Math.abs(this.player.x - MAP_WIDTH / 2) < MAP_WIDTH / 6 &&
      this.player.y > MAP_HEIGHT * 2 / 3
    const left = this.player.x < MAP_WIDTH / 3
    const right = this.player.x > MAP_WIDTH * 2 / 3
    if (wave === 0 ? center || top || bottom : left || right) {
      this.onLaserHit(CHAPTER4_HUGE_BOSS_LASER_DAMAGE)
    }
  }

  createPillars(): void {
    // TODO: SPEC không nêu số lượng và vị trí Thiên trụ.
    ;[MAP_WIDTH / 3, MAP_WIDTH * 2 / 3].forEach((x) => {
      const body = this.scene.add.rectangle(x, MAP_HEIGHT / 2, 72, 150, 0x77717e).setDepth(5)
      this.scene.physics.add.existing(body, true)
      const collider = this.scene.physics.add.collider(this.player, body)
      this.pillars.push({ body, hp: CHAPTER4_HUGE_BOSS_PILLAR_HP, collider })
    })
  }

  hitBy(shot: Gunshot): void {
    this.pillars.slice().forEach((pillar) => {
      if (distanceToSegment(pillar.body.x, pillar.body.y, shot) > pillar.body.displayWidth / 2) return
      pillar.hp -= shot.damage
      if (pillar.hp <= 0) {
        pillar.collider.destroy()
        pillar.body.destroy()
        this.pillars.splice(this.pillars.indexOf(pillar), 1)
      }
    })
  }

  clear(): void {
    this.clearEffects()
    this.pillars.forEach(({ body, collider }) => {
      collider.destroy()
      body.destroy()
    })
    this.pillars.length = 0
  }

  private clearEffects(): void {
    this.effects.forEach((effect) => {
      this.scene.tweens.killTweensOf(effect)
      effect.destroy()
    })
    this.effects.length = 0
  }
}
