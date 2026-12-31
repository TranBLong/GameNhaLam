import Phaser from 'phaser'
import { GAME_HEIGHT, GAME_WIDTH } from './config'
import { ProgressStore } from './ProgressStore'
import { fadeInScene } from './SceneTransitions'
import { AudioSettingsOverlay } from './AudioSettingsOverlay'
import { audioManager } from './AudioManager'

export class MainMenuScene extends Phaser.Scene {
  private readonly progress = new ProgressStore()
  private readonly audioSettings = new AudioSettingsOverlay(this)

  constructor() {
    super('MainMenu')
  }

  create(): void {
    fadeInScene(this)
    audioManager.unlock()
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      audioManager.stopAmbience()
      audioManager.stopSceneAudio()
    })
    this.drawBackground()
    this.add.text(GAME_WIDTH / 2, 130, 'GAME NHÀ LÀM', {
      fontFamily: 'monospace',
      fontSize: '42px',
      color: '#d8d1bd',
    }).setOrigin(0.5)
    this.add.text(GAME_WIDTH / 2, 178, 'SINH TỒN • HÀNH TRÌNH QUÂN KHU 18', {
      fontFamily: 'monospace',
      fontSize: '15px',
      color: '#9da89b',
    }).setOrigin(0.5)
    this.addButton(
      GAME_HEIGHT / 2 - 35,
      'Tiếp tục',
      () => {
        const target = this.progress.resumeTarget()
        if (target) this.scene.start(target.scene, target.data)
      },
      !this.progress.hasSave(),
    )
    this.addButton(GAME_HEIGHT / 2 + 35, 'Chơi mới', () => this.confirmNewGame())
    this.addButton(GAME_HEIGHT / 2 + 105, 'Chọn chương', () => {
      this.scene.start('ChapterSelect')
    })
    this.addButton(GAME_HEIGHT / 2 + 175, 'Thông tin / Hướng dẫn', () => {
      this.scene.start('Chapter1')
    })
    this.addButton(GAME_HEIGHT / 2 + 245, 'Cài đặt âm thanh', () => {
      this.audioSettings.show()
    })
  }

  private drawBackground(): void {
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x0b1110).setOrigin(0)
    this.add.rectangle(0, GAME_HEIGHT * 0.62, GAME_WIDTH, GAME_HEIGHT * 0.38, 0x1a2521)
      .setOrigin(0)
    this.add.rectangle(0, GAME_HEIGHT * 0.78, GAME_WIDTH, 8, 0x3b463b).setOrigin(0)
    for (let x = 40; x < GAME_WIDTH; x += 150) {
      const dead = x % 300 === 40
      this.add.image(x, GAME_HEIGHT * 0.58, dead ? 'tree-dead' : 'tree-pine')
        .setDepth(1).setScale(dead ? 0.7 : 0.85).setAlpha(0.9)
    }
    const moon = this.add.circle(GAME_WIDTH - 150, 120, 54, 0x9da8a0, 0.14).setDepth(1)
    moon.setStrokeStyle(3, 0xadb7ad, 0.25)
    this.add.text(44, GAME_HEIGHT - 54, 'TÍN HIỆU KHẨN CẤP: QUÂN KHU 18', {
      fontFamily: 'monospace',
      fontSize: '13px',
      color: '#71806e',
    })
  }

  private addButton(
    y: number,
    text: string,
    action: () => void,
    disabled = false,
  ): void {
    const button = this.add.text(GAME_WIDTH / 2, y, text, {
      fontFamily: 'monospace',
      fontSize: '21px',
      color: disabled ? '#6d716c' : '#f0ebdd',
      backgroundColor: disabled ? '#252925' : '#39463a',
      padding: { x: 28, y: 12 },
    }).setOrigin(0.5)
    if (disabled) return
    button.setInteractive({ useHandCursor: true })
    button.on('pointerover', () => button.setBackgroundColor('#59694f'))
    button.on('pointerout', () => button.setBackgroundColor('#39463a'))
    button.on('pointerdown', () => {
      button.setBackgroundColor('#713d36')
      button.setScale(0.96)
      this.time.delayedCall(80, action)
    })
  }

  private confirmNewGame(): void {
    if (!this.progress.hasSave()) {
      this.progress.reset()
      this.scene.start('Chapter1')
      return
    }
    const panel = this.add.rectangle(
      GAME_WIDTH / 2, GAME_HEIGHT / 2, 540, 190, 0x252a25, 0.98,
    ).setStrokeStyle(2, 0x8e987d).setDepth(20)
    const message = this.add.text(
      GAME_WIDTH / 2,
      GAME_HEIGHT / 2 - 42,
      'Bắt đầu lại sẽ ghi đè tiến trình hiện tại.\nBạn có chắc chắn?',
      { fontFamily: 'monospace', fontSize: '18px', color: '#f0ebdd', align: 'center' },
    ).setOrigin(0.5).setDepth(21)
    const start = this.add.text(
      GAME_WIDTH / 2 - 85, GAME_HEIGHT / 2 + 42, 'Bắt đầu lại',
      { fontFamily: 'monospace', fontSize: '17px', color: '#fff', backgroundColor: '#713d36', padding: { x: 12, y: 9 } },
    ).setOrigin(0.5).setDepth(21).setInteractive({ useHandCursor: true })
    const cancel = this.add.text(
      GAME_WIDTH / 2 + 100, GAME_HEIGHT / 2 + 42, 'Hủy',
      { fontFamily: 'monospace', fontSize: '17px', color: '#fff', backgroundColor: '#39463a', padding: { x: 20, y: 9 } },
    ).setOrigin(0.5).setDepth(21).setInteractive({ useHandCursor: true })
    start.on('pointerdown', () => {
      this.progress.reset()
      this.scene.start('Chapter1')
    })
    cancel.on('pointerdown', () => {
      panel.destroy()
      message.destroy()
      start.destroy()
      cancel.destroy()
    })
  }
}
