import Phaser from 'phaser'
import walkmanMusicUrl from '../../../assets/walkman_music.mp3'
import {
  BATTERY_FULL_DURATION_SECONDS,
  CAR_PHONE_CHARGE_PERCENT_PER_SECOND,
  GAME_HEIGHT,
  GAME_WIDTH,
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

export class PhoneSystem {
  private hp = PLAYER_MAX_HP
  private mind = PLAYER_INITIAL_MIND
  private battery = PLAYER_INITIAL_BATTERY
  private musicEnabled = false
  private interferenceActive = false
  private readonly statusText: Phaser.GameObjects.Text
  private readonly hudPanel: Phaser.GameObjects.Rectangle
  private readonly brainNoise: Phaser.GameObjects.Graphics
  private readonly musicAudio = new Audio(walkmanMusicUrl)
  isGameOver = false

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly player: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody,
    private readonly isInventoryOpen: () => boolean,
  ) {
    this.hudPanel = scene.add
      .rectangle(12, 12, GAME_WIDTH - 24, 94, 0x11151a, 0.88)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(10)
    this.statusText = scene.add
      .text(28, 22, '', {
        fontFamily: 'monospace',
        fontSize: '18px',
        color: '#f5f2e9',
        lineSpacing: 6,
      })
      .setScrollFactor(0)
      .setDepth(11)
    this.brainNoise = scene.add.graphics().setScrollFactor(0).setDepth(20)
    scene.time.addEvent({
      delay: MIND_INTERFERENCE_INTERVAL_MS,
      loop: true,
      callback: this.updateInterference,
      callbackScope: this,
    })
    this.musicAudio.loop = true
    scene.input.on(Phaser.Input.Events.POINTER_DOWN, this.handlePointerDown, this)
    scene.game.canvas.addEventListener('contextmenu', this.preventContextMenu)
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, this.onShutdown, this)
  }

  get mindPercent(): number {
    return this.mind
  }
  update(deltaSeconds: number): void {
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
  takeDamage(amount: number): void { this.hp = Math.max(0, this.hp - amount) }
  receiveWaveAttack(brainGain: number): void {
    this.stopMusic()
    this.mind = Math.min(MIND_GAME_OVER_PERCENT, this.mind + brainGain)
  }
  chargePhone(deltaSeconds: number): void { this.battery = Math.min(PLAYER_INITIAL_BATTERY, this.battery + CAR_PHONE_CHARGE_PERCENT_PER_SECOND * deltaSeconds) }
  updateHud(distanceKm: number, sprintStatus: string, inventoryStatus: string): void {
    this.statusText.setText(
      `HP ${Math.ceil(this.hp)} / ${PLAYER_MAX_HP}    Não ${Math.ceil(this.mind)}%    Pin ${Math.ceil(this.battery)}%    Còn ${distanceKm.toFixed(1)} km\n` +
        `Nhạc: ${this.musicEnabled ? 'Bật' : 'Tắt'} (chuột phải)    WASD di chuyển | Shift chạy | Q lướt\n` +
        `${sprintStatus}    ${inventoryStatus}`,
    )
    this.hudPanel.setSize(GAME_WIDTH - 24, this.statusText.height + 22)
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
    this.brainNoise.setVisible(active)
    this.scene.game.canvas.style.filter =
      this.mind >= MIND_BLUR_PERCENT ? 'blur(2px) brightness(0.82)' : ''
  }

  private updateInterference(): void {
    this.brainNoise.clear()
    if (this.mind < MIND_SCREEN_SHAKE_PERCENT || this.isGameOver) {
      return
    }
    this.brainNoise.fillStyle(0x9b2b83, 0.16)
    for (let i = 0; i < 10; i += 1) {
      this.brainNoise.fillRect(
        Phaser.Math.Between(0, GAME_WIDTH - 1),
        Phaser.Math.Between(0, GAME_HEIGHT),
        Phaser.Math.Between(20, GAME_WIDTH / 2),
        Phaser.Math.Between(1, 5),
      )
    }
  }
  private handlePointerDown(pointer: Phaser.Input.Pointer): void {
    if (pointer.button !== 2 || this.isGameOver || this.isInventoryOpen()) {
      return
    }
    if (this.musicEnabled) {
      this.stopMusic()
    } else if (this.battery > 0) {
      this.musicEnabled = true
      void this.musicAudio.play().catch(() => {
        this.musicEnabled = false
      })
    }
  }

  private stopMusic(): void {
    this.musicEnabled = false
    this.musicAudio.pause()
    this.musicAudio.currentTime = 0
  }

  private showGameOver(message: string): void {
    this.isGameOver = true
    this.player.setVelocity(0, 0)
    this.stopMusic()
    const shade = this.scene.add
      .rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.78)
      .setOrigin(0)
    const title = this.scene.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 70, 'THUA CUỘC', {
        fontFamily: 'monospace',
        fontSize: '48px',
        color: '#f3d9d3',
      })
      .setOrigin(0.5)
    const reason = this.scene.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 15, message, {
        fontFamily: 'monospace',
        fontSize: '18px',
        color: '#ffffff',
      })
      .setOrigin(0.5)
    const retry = this.scene.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 55, 'Thử lại', {
        fontFamily: 'monospace',
        fontSize: '22px',
        color: '#111111',
        backgroundColor: '#f3d9d3',
        padding: { x: 24, y: 12 },
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true }).setScrollFactor(0)
    retry.on('pointerdown', () => this.scene.scene.restart())
    this.scene.add.container(0, 0, [shade, title, reason, retry]).setScrollFactor(0).setDepth(30)
  }

  private preventContextMenu = (event: MouseEvent): void => event.preventDefault()

  private onShutdown(): void {
    this.stopMusic()
    this.scene.game.canvas.removeEventListener('contextmenu', this.preventContextMenu)
  }
}
