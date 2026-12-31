import Phaser from 'phaser'
import {
  GAME_HEIGHT,
  GAME_WIDTH,
  MIND_SCREEN_SHAKE_PERCENT,
  PLAYER_MAX_HP,
} from '../config'

export class PhoneHud {
  private readonly statusText: Phaser.GameObjects.Text
  private readonly panel: Phaser.GameObjects.Rectangle
  private readonly brainNoise: Phaser.GameObjects.Graphics
  private readonly bars: Phaser.GameObjects.Graphics

  constructor(private readonly scene: Phaser.Scene) {
    this.panel = scene.add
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
    this.bars = scene.add.graphics().setScrollFactor(0).setDepth(12)
    this.brainNoise = scene.add.graphics().setScrollFactor(0).setDepth(20)
  }

  update(
    distanceKm: number | undefined,
    sprintStatus: string,
    inventoryStatus: string,
    hp: number,
    mind: number,
    battery: number,
    musicEnabled: boolean,
  ): void {
    const distanceStatus = distanceKm === undefined
      ? 'Quãng đường chưa xác định'
      : `Còn ${distanceKm.toFixed(1)} km`
    this.statusText.setText(
      `HP ${Math.ceil(hp)} / ${PLAYER_MAX_HP}    Não ${Math.ceil(mind)}%    Pin ${Math.ceil(battery)}%    ${distanceStatus}\n` +
        `Nhạc: ${musicEnabled ? 'Bật' : 'Tắt'} (Q)    WASD di chuyển | Shift chạy | Chuột phải lướt\n` +
        `${sprintStatus}    ${inventoryStatus}`,
    )
    this.panel.setSize(GAME_WIDTH - 24, 104)
    this.drawBars(hp, mind, battery)
  }

  private drawBars(hp: number, mind: number, battery: number): void {
    this.bars.clear()
    const y = 76
    const entries = [
      { x: 28, label: 'HP', value: hp / PLAYER_MAX_HP, color: 0xa84d4d },
      { x: 250, label: 'NAO', value: mind / 100, color: 0x9b5da1 },
      { x: 472, label: 'PIN', value: battery / 100, color: 0x78a79a },
    ] as const
    entries.forEach((entry) => {
      this.bars.fillStyle(0x090b0d, 0.95)
      this.bars.fillRect(entry.x, y, 190, 12)
      this.bars.fillStyle(entry.color, 1)
      this.bars.fillRect(entry.x + 2, y + 2, Math.floor(186 * entry.value), 8)
    })
  }

  showDamage(): void {
    const flash = this.scene.add.rectangle(
      0, 0, GAME_WIDTH, GAME_HEIGHT, 0x8f1d2e, 0.28,
    ).setOrigin(0).setScrollFactor(0).setDepth(25)
    this.scene.tweens.add({
      targets: flash,
      alpha: 0,
      duration: 180,
      onComplete: () => flash.destroy(),
    })
  }

  setBrainNoiseVisible(visible: boolean): void {
    this.brainNoise.setVisible(visible)
  }

  updateInterference(mind: number, isGameOver: boolean): void {
    this.brainNoise.clear()
    if (mind < MIND_SCREEN_SHAKE_PERCENT || isGameOver) return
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

  showGameOver(message: string, onRetry: () => void): void {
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
      .setInteractive({ useHandCursor: true })
      .setScrollFactor(0)
    retry.on('pointerdown', onRetry)
    this.scene.add.container(0, 0, [shade, title, reason, retry])
      .setScrollFactor(0)
      .setDepth(30)
  }
}
