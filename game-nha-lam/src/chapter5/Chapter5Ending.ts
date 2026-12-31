import Phaser from 'phaser'
import { GAME_HEIGHT, GAME_WIDTH } from '../config'
import type { Chapter5Horde } from './Chapter5Horde'
import { showChapter5Credits } from './Chapter5Credits'
export class Chapter5Ending {
  private readonly objects: Phaser.GameObjects.GameObject[] = []
  private button?: Phaser.GameObjects.Text
  private squad?: Phaser.GameObjects.Container
  private audioContext?: AudioContext
  private noiseSource?: AudioBufferSourceNode
  private destroyed = false

  constructor(private readonly scene: Phaser.Scene) {
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, this.destroy, this)
  }

  start(horde: Chapter5Horde): void {
    this.showAnnouncement()
    horde.retreat(() => this.showRescue())
  }
  destroy(): void {
    if (this.destroyed) return
    this.destroyed = true
    this.scene.events.off(Phaser.Scenes.Events.SHUTDOWN, this.destroy, this)
    if (this.squad) this.scene.tweens.killTweensOf(this.squad)
    this.squad?.destroy()
    this.stopWhiteNoise()
    this.clearObjects()
  }
  private showRescue(): void {
    const soldier1 = this.scene.add.rectangle(-24, 0, 26, 50, 0x465b43)
    const soldier2 = this.scene.add.rectangle(18, 8, 26, 50, 0x596b4d)
    const label = this.scene.add.text(0, -38, 'ĐỘI TRINH SÁT', {
      fontFamily: 'monospace',
      fontSize: '15px',
      color: '#e4e5cf',
    }).setOrigin(0.5)
    this.squad = this.scene.add.container(GAME_WIDTH + 80, GAME_HEIGHT * 0.68, [
      soldier1, soldier2, label,
    ]).setScrollFactor(0).setDepth(50)
    this.scene.tweens.add({
      targets: this.squad,
      x: GAME_WIDTH / 2 + 90,
      duration: 1200,
      onComplete: () => {
        this.squad?.destroy()
        this.squad = undefined
        this.showCard(
          'ĐƯỢC GIẢI CỨU',
          'Đội trinh sát đưa cô vào trụ sở Quân Khu 18, nơi an toàn. Cô được hướng dẫn cách sống chung với Dark Word và tránh bị đồng hóa.',
          'Đến cảnh đêm',
          () => this.showNight(),
        )
      },
    })
  }
  private showNight(): void {
    this.clearObjects()
    this.squad?.destroy()
    this.squad = undefined
    this.objects.push(this.scene.add.rectangle(
      0, 0, GAME_WIDTH, GAME_HEIGHT, 0x080b13,
    ).setOrigin(0).setScrollFactor(0).setDepth(45))
    const staticNoise = this.scene.add.graphics().setScrollFactor(0).setDepth(46)
    for (let index = 0; index < 90; index += 1) {
      staticNoise.fillStyle(0xe6e8ed, Math.random() * 0.22)
      staticNoise.fillRect(
        Phaser.Math.Between(0, GAME_WIDTH),
        Phaser.Math.Between(0, GAME_HEIGHT),
        Phaser.Math.Between(1, 10),
        1,
      )
    }
    this.objects.push(staticNoise)
    this.objects.push(this.scene.add.text(
      GAME_WIDTH / 2, GAME_HEIGHT / 2 - 38,
      'Cô tháo tai nghe. Căn phòng yên tĩnh. Tiếng ồn trắng vang lên.',
      {
        fontFamily: 'monospace',
        fontSize: '17px',
        color: '#e6e8ed',
        align: 'center',
        wordWrap: { width: GAME_WIDTH - 140 },
      },
    ).setOrigin(0.5).setScrollFactor(0).setDepth(47))
    this.objects.push(this.scene.add.text(
      GAME_WIDTH / 2, GAME_HEIGHT / 2 + 22, '"Chạy đi con."',
      { fontFamily: 'monospace', fontSize: '26px', color: '#ffffff' },
    ).setOrigin(0.5).setScrollFactor(0).setDepth(47))
    this.startWhiteNoise()
    this.addButton('Xem danh đề', () => this.showCredits())
  }
  private showCredits(): void {
    this.stopWhiteNoise()
    this.clearObjects()
    showChapter5Credits(this.scene)
  }
  private showCard(
    title: string,
    body: string,
    action: string,
    onAction: () => void,
  ): void {
    this.clearObjects()
    this.objects.push(this.scene.add.rectangle(
      0, 0, GAME_WIDTH, GAME_HEIGHT, 0x080b0c, 0.92,
    ).setOrigin(0).setScrollFactor(0).setDepth(45))
    this.objects.push(this.scene.add.text(
      GAME_WIDTH / 2, GAME_HEIGHT / 2 - 64, title,
      { fontFamily: 'monospace', fontSize: '31px', color: '#e5dfcd', align: 'center' },
    ).setOrigin(0.5).setScrollFactor(0).setDepth(46))
    this.objects.push(this.scene.add.text(
      GAME_WIDTH / 2, GAME_HEIGHT / 2, body,
      {
        fontFamily: 'monospace',
        fontSize: '17px',
        color: '#ffffff',
        align: 'center',
        wordWrap: { width: GAME_WIDTH - 160 },
      },
    ).setOrigin(0.5).setScrollFactor(0).setDepth(46))
    this.addButton(action, onAction)
  }
  private showAnnouncement(): void {
    this.objects.push(this.scene.add.rectangle(
      0, 0, GAME_WIDTH, GAME_HEIGHT, 0x080b0c, 0.74,
    ).setOrigin(0).setScrollFactor(0).setDepth(45))
    this.objects.push(this.scene.add.text(
      GAME_WIDTH / 2, GAME_HEIGHT / 2 - 38, 'LOA QUÂN KHU 18',
      { fontFamily: 'monospace', fontSize: '31px', color: '#e5dfcd' },
    ).setOrigin(0.5).setScrollFactor(0).setDepth(46))
    this.objects.push(this.scene.add.text(
      GAME_WIDTH / 2, GAME_HEIGHT / 2 + 20,
      'Một dải tần số vang lên. Tinh thể Obsidian rạn nứt; bầy quái lùi dần.',
      {
        fontFamily: 'monospace',
        fontSize: '17px',
        color: '#ffffff',
        align: 'center',
        wordWrap: { width: GAME_WIDTH - 160 },
      },
    ).setOrigin(0.5).setScrollFactor(0).setDepth(46))
  }
  private addButton(label: string, action: () => void): void {
    this.button?.destroy()
    this.button = this.scene.add.text(
      GAME_WIDTH / 2, GAME_HEIGHT - 82, label,
      {
        fontFamily: 'monospace',
        fontSize: '19px',
        color: '#ffffff',
        backgroundColor: '#39463a',
        padding: { x: 18, y: 10 },
      },
    ).setOrigin(0.5).setScrollFactor(0).setDepth(48)
      .setInteractive({ useHandCursor: true })
    this.button.on('pointerdown', action)
  }
  private clearObjects(): void {
    this.objects.forEach((object) => object.destroy())
    this.objects.length = 0
    this.button?.destroy()
    this.button = undefined
  }

  private startWhiteNoise(): void {
    try {
      const context = new AudioContext()
      const buffer = context.createBuffer(1, context.sampleRate, context.sampleRate)
      const samples = buffer.getChannelData(0)
      for (let index = 0; index < samples.length; index += 1) {
        samples[index] = Math.random() * 2 - 1
      }
      const source = context.createBufferSource()
      const volume = context.createGain()
      source.buffer = buffer
      source.loop = true
      volume.gain.value = 0.025
      source.connect(volume).connect(context.destination)
      source.start()
      this.audioContext = context
      this.noiseSource = source
    } catch (error) {
      console.error('Không thể phát tiếng ồn trắng.', error)
    }
  }

  private stopWhiteNoise(): void {
    this.noiseSource?.stop()
    this.noiseSource = undefined
    this.audioContext?.close().catch((error) => {
      console.error('Không thể dừng tiếng ồn trắng.', error)
    })
    this.audioContext = undefined
  }
}
