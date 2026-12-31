import Phaser from 'phaser'
import type { Chapter3Systems } from './Chapter3Systems'
import type { Chapter3Story } from './Chapter3Story'
import {
  CHAPTER3_BACKUP_BATTERY_CHARGE_PERCENT,
  GAME_HEIGHT,
  GAME_WIDTH,
  PLAYER_INITIAL_BATTERY,
} from '../config'
import type { Chapter3Checkpoint } from './Chapter3CheckpointStore'

const ENDING_DIALOGUE =
  'Xe của ba... Con xin lỗi. May mà mình mang theo sạc dự phòng. Mong nó giúp mình đến được nơi đó.'

export class Chapter3Endgame {
  private readonly batteryKey: Phaser.Input.Keyboard.Key
  private transitionStarted = false
  private bossDefeated: boolean

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly systems: Chapter3Systems,
    private readonly story: Chapter3Story,
    bossDefeated: boolean,
    private readonly onBossDefeated: () => void,
    private readonly save: (checkpoint: Chapter3Checkpoint['checkpoint']) => void,
    private readonly continueChapter: () => void,
  ) {
    this.bossDefeated = bossDefeated
    const keyboard = scene.input.keyboard
    if (!keyboard) throw new Error('Keyboard input is unavailable')
    this.batteryKey = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.P)
    if (systems.boss) scene.events.once('beast-defeated', this.handleBossDefeated, this)
    if (bossDefeated) this.showEnding()
  }

  update(): void {
    if (this.bossDefeated && Phaser.Input.Keyboard.JustDown(this.batteryKey)) {
      this.useBackupBattery()
    }
  }

  private handleBossDefeated(): void {
    if (this.bossDefeated) return
    this.bossDefeated = true
    this.onBossDefeated()
    this.showEnding()
    this.save('boss-defeated')
  }

  private showEnding(): void {
    this.story.showDialogue(ENDING_DIALOGUE)
    this.story.showNotice('Nhấn phím P để sạc điện thoại')
    const button = this.scene.add.text(
      GAME_WIDTH / 2,
      GAME_HEIGHT / 2,
      'Tiếp tục Chương 4',
      {
        fontFamily: 'monospace',
        fontSize: '20px',
        color: '#ffffff',
        backgroundColor: '#315b46',
        padding: { x: 16, y: 10 },
      },
    ).setOrigin(0.5).setScrollFactor(0).setDepth(41)
      .setInteractive({ useHandCursor: true })
    button.on('pointerdown', () => this.continueOnce())
  }

  private useBackupBattery(): void {
    const { inventory, phone } = this.systems
    if (!inventory.hasBackupBatteryPack) {
      this.story.showNotice('Chưa nhặt Pin dự phòng.')
      return
    }
    if (CHAPTER3_BACKUP_BATTERY_CHARGE_PERCENT === undefined) {
      this.story.showNotice('Chưa xác định mức sạc của Pin dự phòng.')
      return
    }
    if (phone.state.battery >= PLAYER_INITIAL_BATTERY) {
      this.story.showNotice('Điện thoại đã đầy pin.')
      return
    }
    if (!inventory.consumeBackupBatteryPack()) return
    phone.chargeBattery(CHAPTER3_BACKUP_BATTERY_CHARGE_PERCENT)
    this.story.showNotice('Đã sạc điện thoại bằng Pin dự phòng.')
    this.save('progress')
  }

  private continueOnce(): void {
    if (this.transitionStarted) return
    this.transitionStarted = true
    this.continueChapter()
  }
}
