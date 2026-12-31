import Phaser from 'phaser'
import { audioManager } from '../AudioManager'
import { PhoneHud } from './PhoneHud'
import {
  BATTERY_FULL_DURATION_SECONDS,
  CAR_PHONE_CHARGE_PERCENT_PER_SECOND,
  MIND_BLUR_PERCENT,
  MIND_GAME_OVER_PERCENT,
  MIND_INTERFERENCE_INTERVAL_MS,
  MIND_INTERFERENCE_SHAKE_DURATION_MS,
  MIND_INTERFERENCE_SHAKE_INTENSITY,
  MIND_SCREEN_SHAKE_PERCENT,
  PLAYER_INITIAL_BATTERY,
  PLAYER_INITIAL_MIND,
  PLAYER_MAX_HP,
  WALKMAN_BRAIN_DRAIN_PER_SECOND,
  WALKMAN_OFF_BRAIN_RESTORE_PER_SECOND,
} from '../config'

export type PhoneState = {
  hp: number
  mind: number
  battery: number
  musicEnabled: boolean
}

export class PhoneSystem {
  private hp = PLAYER_MAX_HP
  private mind = PLAYER_INITIAL_MIND
  private battery = PLAYER_INITIAL_BATTERY
  private musicEnabled = false
  private interferenceActive = false
  private readonly musicKey: Phaser.Input.Keyboard.Key
  private readonly hud: PhoneHud
  private musicSilencedByAttack = false
  isGameOver = false

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly player: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody,
    private readonly isInventoryOpen: () => boolean,
    initialState?: PhoneState,
    enableMusicKey = false,
    private readonly onRetry?: () => void,
  ) {
    const keyboard = scene.input.keyboard
    if (!keyboard) {
      throw new Error('Keyboard input is unavailable')
    }
    this.musicKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.Q)
    if (initialState) {
      this.hp = initialState.hp
      this.mind = initialState.mind
      this.battery = initialState.battery
      this.musicEnabled = initialState.musicEnabled
      audioManager.setSettings({ musicEnabled: initialState.musicEnabled })
    }
    this.hud = new PhoneHud(scene)
    scene.time.addEvent({
      delay: MIND_INTERFERENCE_INTERVAL_MS,
      loop: true,
      callback: this.updateInterference,
      callbackScope: this,
    })
    if (this.musicEnabled && this.battery > 0) {
      audioManager.playWalkman()
    }
    if (enableMusicKey) {
      scene.input.on(Phaser.Input.Events.POINTER_DOWN, this.handleMusicPointer, this)
    }
    scene.game.canvas.addEventListener('contextmenu', this.preventContextMenu)
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, this.onShutdown, this)
  }

  get mindPercent(): number {
    return this.mind
  }
  get state(): PhoneState {
    return {
      hp: this.hp,
      mind: this.mind,
      battery: this.battery,
      musicEnabled: this.musicEnabled,
    }
  }
  update(deltaSeconds: number): void {
    if (Phaser.Input.Keyboard.JustDown(this.musicKey)) {
      this.toggleMusic()
    }
    if (this.musicEnabled && this.battery > 0) {
      this.battery = Math.max(
        0,
        this.battery -
          (PLAYER_INITIAL_BATTERY * deltaSeconds) / BATTERY_FULL_DURATION_SECONDS,
      )
      this.mind = Math.max(
        0,
        this.mind - WALKMAN_BRAIN_DRAIN_PER_SECOND * deltaSeconds,
      )
      if (this.battery <= 0) {
        this.stopMusic()
      }
    } else {
      this.mind = Math.min(
        MIND_GAME_OVER_PERCENT,
        this.mind + WALKMAN_OFF_BRAIN_RESTORE_PER_SECOND * deltaSeconds,
      )
    }
    this.updateMindEffects()
    if (this.hp <= 0 || this.mind >= MIND_GAME_OVER_PERCENT) {
      this.showGameOver(this.hp <= 0 ? 'Bạn đã gục ngã.' : 'Lời Thì Thầm đã lấn át bạn.')
    }
  }
  heal(amount: number): void { this.hp = Math.min(PLAYER_MAX_HP, this.hp + amount) }
  takeDamage(amount: number): void {
    this.hp = Math.max(0, this.hp - amount)
    this.hud.showDamage()
    this.player.setTexture('player-hit')
    this.scene.time.delayedCall(140, () => {
      if (this.player.active) this.player.setTexture('player-idle')
    })
  }
  receiveWaveAttack(brainGain: number): void {
    this.stopMusic()
    this.musicSilencedByAttack = true
    this.mind = Math.min(MIND_GAME_OVER_PERCENT, this.mind + brainGain)
  }
  chargeBattery(percent: number): void {
    this.battery = Math.min(PLAYER_INITIAL_BATTERY, this.battery + percent)
  }
  chargePhone(deltaSeconds: number): void { this.battery = Math.min(PLAYER_INITIAL_BATTERY, this.battery + CAR_PHONE_CHARGE_PERCENT_PER_SECOND * deltaSeconds) }

  updateHud(
    distanceKm: number | undefined,
    sprintStatus: string,
    inventoryStatus: string,
  ): void {
    this.hud.update(
      distanceKm,
      sprintStatus,
      inventoryStatus,
      this.hp,
      this.mind,
      this.battery,
      this.musicEnabled,
    )
  }
  private updateMindEffects(): void {
    const active = this.mind >= MIND_SCREEN_SHAKE_PERCENT
    if (active && !this.interferenceActive) {
      this.scene.cameras.main.shake(
        MIND_INTERFERENCE_SHAKE_DURATION_MS,
        MIND_INTERFERENCE_SHAKE_INTENSITY,
      )
    }
    this.interferenceActive = active
    this.hud.setBrainNoiseVisible(active)
    this.scene.game.canvas.style.filter =
      this.mind >= MIND_BLUR_PERCENT ? 'blur(2px) brightness(0.82)' : ''
  }
  private updateInterference(): void {
    this.hud.updateInterference(this.mind, this.isGameOver)
  }
  private toggleMusic(): void {
    if (this.isGameOver || this.isInventoryOpen()) return
    if (this.musicEnabled) {
      this.stopMusic()
    } else if (this.battery > 0) {
      this.musicSilencedByAttack = false
      this.musicEnabled = true
      audioManager.setSettings({ musicEnabled: true })
      audioManager.playWalkman()
    }
  }
  private handleMusicPointer(pointer: Phaser.Input.Pointer): void {
    if (
      pointer.button !== 2 || !this.musicSilencedByAttack ||
      this.battery <= 0 || this.isInventoryOpen()
    ) return
    this.toggleMusic()
  }
  stopMusic(): void {
    this.musicEnabled = false
    audioManager.setSettings({ musicEnabled: false })
    audioManager.stopWalkman()
  }
  private showGameOver(message: string): void {
    this.isGameOver = true
    this.player.setVelocity(0, 0)
    this.stopMusic()
    this.hud.showGameOver(
      message,
      this.onRetry ?? (() => this.scene.scene.restart()),
    )
  }
  private preventContextMenu = (event: MouseEvent): void => event.preventDefault()
  private onShutdown(): void {
    audioManager.stopWalkman()
    audioManager.stopSceneAudio()
    this.scene.game.canvas.style.filter = ''
    this.scene.game.canvas.removeEventListener('contextmenu', this.preventContextMenu)
    this.scene.input.off(Phaser.Input.Events.POINTER_DOWN, this.handleMusicPointer, this)
  }
}
