import Phaser from 'phaser'
import { audioManager } from '../AudioManager'
import {
  AMMO_PER_MAGAZINE,
  GLOCK_DAMAGE,
  GLOCK_FIRE_INTERVAL_SECONDS,
  GLOCK_INITIAL_MAGAZINE,
  GLOCK_INITIAL_RESERVE,
  GLOCK_MAGAZINE_SIZE,
  GLOCK_RANGE_PX,
  GLOCK_RELOAD_SECONDS,
} from '../config'

export type GunState = {
  hasGun: boolean
  initialized: boolean
  magazine: number
  reserve: number
}

export class GunSystem {
  private readonly reloadKey: Phaser.Input.Keyboard.Key
  private hasGun = false
  private initialized = false
  private magazine = 0
  private reserve = 0
  private reloadRemaining = 0
  private lastShotAt?: number

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly player: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody,
    private readonly hasAmmoMagazine: () => boolean,
    private readonly isInputBlocked: () => boolean,
    private readonly isGameOver: () => boolean,
    initialState?: GunState,
    private readonly fireIntervalSeconds = GLOCK_FIRE_INTERVAL_SECONDS,
  ) {
    if (initialState) {
      this.hasGun = initialState.hasGun
      this.initialized = initialState.initialized
      this.magazine = initialState.magazine
      this.reserve = initialState.reserve
    }
    const keyboard = scene.input.keyboard
    if (!keyboard) {
      throw new Error('Keyboard input is unavailable')
    }
    this.reloadKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.R)
    scene.input.on(Phaser.Input.Events.POINTER_DOWN, this.handlePointerDown, this)
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, this.onShutdown, this)
  }

  get status(): string {
    if (!this.hasGun) {
      return 'Súng: chưa nhặt'
    }
    const reloading = this.reloadRemaining > 0
      ? ` | Đang nạp ${this.reloadRemaining.toFixed(1)} s`
      : ''
    return `Đạn trong súng / mang theo: ${this.magazine} / ${this.reserve}${reloading}`
  }

  get state(): GunState {
    return {
      hasGun: this.hasGun,
      initialized: this.initialized,
      magazine: this.magazine,
      reserve: this.reserve,
    }
  }

  pickup(): void {
    if (!this.initialized) {
      this.magazine = GLOCK_INITIAL_MAGAZINE
      this.reserve = GLOCK_INITIAL_RESERVE
      this.initialized = true
    }
    this.hasGun = true
  }

  drop(): void {
    this.hasGun = false
    this.reloadRemaining = 0
  }

  update(deltaSeconds: number): void {
    if (!this.hasGun || this.isGameOver()) {
      return
    }
    if (!this.isInputBlocked() && Phaser.Input.Keyboard.JustDown(this.reloadKey)) {
      this.startReload()
      return
    }
    if (this.reloadRemaining <= 0) {
      return
    }
    this.reloadRemaining = Math.max(0, this.reloadRemaining - deltaSeconds)
    if (this.reloadRemaining === 0) {
      const transferred = Math.min(
        GLOCK_MAGAZINE_SIZE - this.magazine,
        this.reserve,
      )
      this.magazine += transferred
      this.reserve -= transferred
    }
  }

  private startReload(): void {
    if (this.reloadRemaining > 0 || this.magazine >= GLOCK_MAGAZINE_SIZE) {
      return
    }
    if (this.reserve === 0 && this.hasAmmoMagazine()) {
      this.reserve += AMMO_PER_MAGAZINE
    }
    if (this.reserve > 0) {
      audioManager.playSfx('reload', 2000)
      this.reloadRemaining = GLOCK_RELOAD_SECONDS
    }
  }

  private handlePointerDown(pointer: Phaser.Input.Pointer): void {
    if (
      pointer.button !== 0 ||
      !this.hasGun ||
      this.isInputBlocked() ||
      this.isGameOver() ||
      this.reloadRemaining > 0 ||
      this.magazine <= 0
    ) {
      return
    }
    const now = this.scene.time.now
    if (
      this.lastShotAt !== undefined &&
      now - this.lastShotAt < this.fireIntervalSeconds * 1000
    ) {
      return
    }
    this.lastShotAt = now
    this.magazine -= 1
    audioManager.playSfx('gun', 150)
    this.fireTrace()
  }

  private onShutdown(): void {
    this.scene.input.off(Phaser.Input.Events.POINTER_DOWN, this.handlePointerDown, this)
  }

  private fireTrace(): void {
    const target = this.scene.input.activePointer.positionToCamera(
      this.scene.cameras.main,
    ) as Phaser.Math.Vector2
    const start = new Phaser.Math.Vector2(this.player.x, this.player.y)
    const direction = target.clone().subtract(start)
    if (direction.lengthSq() === 0) {
      direction.set(1, 0)
    } else {
      direction.normalize()
    }
    const distance = Math.min(
      GLOCK_RANGE_PX,
      Phaser.Math.Distance.Between(start.x, start.y, target.x, target.y),
    )
    const end = start.clone().add(direction.scale(distance))
    this.player.setTint(0xffe7a0)
    this.scene.time.delayedCall(70, () => {
      if (this.player.active) this.player.clearTint()
    })
    const flash = this.scene.add.circle(start.x, start.y, 7, 0xffd36a, 0.9).setDepth(6)
    this.scene.tweens.add({
      targets: flash,
      alpha: 0,
      scale: 2.2,
      duration: 90,
      onComplete: () => flash.destroy(),
    })
    const trace = this.scene.add
      .line(
        start.x,
        start.y,
        0,
        0,
        end.x - start.x,
        end.y - start.y,
        0xf6e27f,
        0.9,
      )
      .setOrigin(0, 0)
      .setDepth(5)
    this.scene.tweens.add({
      targets: trace,
      alpha: 0,
      duration: GLOCK_FIRE_INTERVAL_SECONDS * 1000,
      onComplete: () => trace.destroy(),
    })
    this.scene.events.emit('gunshot', { start, end, damage: GLOCK_DAMAGE })
  }
}
