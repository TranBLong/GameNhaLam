import Phaser from 'phaser'
import { audioManager } from './AudioManager'
import { GAME_HEIGHT, GAME_WIDTH } from './config'

export class AudioSettingsOverlay {
  private container?: Phaser.GameObjects.Container

  constructor(private readonly scene: Phaser.Scene) {}

  show(): void {
    if (this.container) return
    const left = GAME_WIDTH / 2 - 260
    const top = GAME_HEIGHT / 2 - 210
    const children: Phaser.GameObjects.GameObject[] = [
      this.scene.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, 560, 420, 0x171b20, 0.98)
        .setStrokeStyle(2, 0x7f907d).setDepth(30),
      this.scene.add.text(GAME_WIDTH / 2, top + 38, 'CÀI ĐẶT ÂM THANH', {
        fontFamily: 'monospace', fontSize: '24px', color: '#f0ebdd',
      }).setOrigin(0.5).setDepth(31),
    ]
    this.addSlider(children, left, top + 100, 'Âm lượng tổng', 'master')
    this.addSlider(children, left, top + 160, 'Âm lượng nhạc', 'music')
    this.addSlider(children, left, top + 220, 'Âm lượng hiệu ứng', 'sfx')
    const state = audioManager.state
    const mute = this.scene.add.text(left, top + 280, state.muted ? 'Tắt âm: BẬT' : 'Tắt âm: TẮT', {
      fontFamily: 'monospace', fontSize: '18px', color: '#f0ebdd',
      backgroundColor: '#39463a', padding: { x: 14, y: 8 },
    }).setInteractive({ useHandCursor: true }).setDepth(31)
    mute.on('pointerdown', () => {
      const next = !audioManager.state.muted
      audioManager.setSettings({ muted: next })
      mute.setText(next ? 'Tắt âm: BẬT' : 'Tắt âm: TẮT')
    })
    children.push(mute)
    const music = this.scene.add.text(left + 260, top + 280,
      state.musicEnabled ? 'Nhạc nền: BẬT' : 'Nhạc nền: TẮT', {
      fontFamily: 'monospace', fontSize: '18px', color: '#f0ebdd',
      backgroundColor: '#39463a', padding: { x: 14, y: 8 },
    }).setInteractive({ useHandCursor: true }).setDepth(31)
    music.on('pointerdown', () => {
      const next = !audioManager.state.musicEnabled
      audioManager.setSettings({ musicEnabled: next })
      if (next) audioManager.playWalkman()
      else audioManager.stopWalkman()
      music.setText(next ? 'Nhạc nền: BẬT' : 'Nhạc nền: TẮT')
    })
    children.push(music)
    const close = this.scene.add.text(GAME_WIDTH / 2, top + 352, 'Đóng', {
      fontFamily: 'monospace', fontSize: '20px', color: '#ffffff',
      backgroundColor: '#713d36', padding: { x: 24, y: 9 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true }).setDepth(31)
    close.on('pointerdown', () => this.close())
    children.push(close)
    this.container = this.scene.add.container(0, 0, children).setDepth(30)
  }

  close(): void {
    this.container?.destroy()
    this.container = undefined
  }

  private addSlider(
    children: Phaser.GameObjects.GameObject[],
    left: number,
    y: number,
    label: string,
    key: 'master' | 'music' | 'sfx',
  ): void {
    const title = this.scene.add.text(left, y - 30, `${label}: ${Math.round(audioManager.state[key] * 100)}%`, {
      fontFamily: 'monospace', fontSize: '17px', color: '#f0ebdd',
    }).setDepth(31)
    const track = this.scene.add.rectangle(left, y, 520, 12, 0x303737)
      .setOrigin(0, 0.5).setInteractive({ useHandCursor: true }).setDepth(31)
    const knob = this.scene.add.circle(left + 520 * audioManager.state[key], y, 10, 0xb6c99f)
      .setInteractive({ useHandCursor: true, draggable: true }).setDepth(32)
    const apply = (pointer: Phaser.Input.Pointer) => {
      const value = Phaser.Math.Clamp((pointer.x - left) / 520, 0, 1)
      knob.x = left + 520 * value
      audioManager.setSettings({ [key]: value })
      title.setText(`${label}: ${Math.round(value * 100)}%`)
    }
    track.on('pointerdown', (pointer: Phaser.Input.Pointer) => apply(pointer))
    knob.on('drag', (_pointer: Phaser.Input.Pointer, dragX: number) => {
      const value = Phaser.Math.Clamp((dragX - left) / 520, 0, 1)
      knob.x = left + 520 * value
      audioManager.setSettings({ [key]: value })
      title.setText(`${label}: ${Math.round(value * 100)}%`)
    })
    children.push(title, track, knob)
  }
}
