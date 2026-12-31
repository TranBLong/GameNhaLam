import Phaser from 'phaser'
import { CHAPTER4_HUGE_BOSS_MAX_HP, MAP_HEIGHT, MAP_WIDTH } from '../config'

export class Chapter4BossVisuals {
  readonly body: Phaser.GameObjects.Arc
  private readonly visual: Phaser.GameObjects.Image
  private readonly label: Phaser.GameObjects.Text
  private readonly status: Phaser.GameObjects.Text
  private readonly notice: Phaser.GameObjects.Text

  constructor(scene: Phaser.Scene) {
    this.body = scene.add.circle(MAP_WIDTH / 2, MAP_HEIGHT / 2, 68, 0x341f47).setAlpha(0).setDepth(4)
    this.visual = scene.add.image(MAP_WIDTH / 2, MAP_HEIGHT / 2, 'huge-boss')
      .setDepth(4).setScale(1.55)
    this.label = scene.add.text(this.body.x, this.body.y, 'Huge Boss', {
      fontFamily: 'monospace', fontSize: '18px', color: '#ffffff',
    }).setOrigin(0.5).setDepth(5)
    this.status = scene.add.text(20, 118, '', {
      fontFamily: 'monospace', fontSize: '17px', color: '#f0d5ff',
      backgroundColor: '#171b20', padding: { x: 8, y: 5 },
    }).setScrollFactor(0).setDepth(41)
    this.notice = scene.add.text(20, 154, '', {
      fontFamily: 'monospace', fontSize: '15px', color: '#ffffff',
      backgroundColor: '#45254d', padding: { x: 8, y: 5 },
    }).setScrollFactor(0).setDepth(41)
  }

  update(hp: number): void {
    this.status.setText(`Huge Boss: ${hp}/${CHAPTER4_HUGE_BOSS_MAX_HP} HP`)
  }

  showNotice(text: string): void {
    this.notice.setText(text)
  }

  throwHeadphones(scene: Phaser.Scene, x: number, y: number): void {
    const headset = scene.add.graphics().setPosition(x, y).setDepth(50)
    headset.lineStyle(5, 0xdadada)
    headset.beginPath()
    headset.arc(0, 0, 16, Math.PI, Math.PI * 2, false)
    headset.strokePath()
    headset.fillStyle(0xdadada)
    headset.fillRoundedRect(-20, -2, 8, 18, 3)
    headset.fillRoundedRect(12, -2, 8, 18, 3)
    scene.tweens.add({
      targets: headset,
      x: x + 90,
      y: y - 90,
      alpha: 0,
      duration: 700,
      onComplete: () => headset.destroy(),
    })
  }

  destroy(): void {
    this.body.destroy()
    this.visual.destroy()
    this.label.destroy()
    this.status.destroy()
    this.notice.destroy()
  }
}
