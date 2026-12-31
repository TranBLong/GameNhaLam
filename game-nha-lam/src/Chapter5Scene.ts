import Phaser from 'phaser'
import { Chapter4CheckpointStore } from './chapter4/Chapter4CheckpointStore'
import type { Chapter4Route } from './chapter4/Chapter4CheckpointStore'
import {
  CHAPTER4_DESTINATION_DISTANCE_KM,
  GAME_HEIGHT,
  GAME_WIDTH,
} from './config'

type Chapter5Entry = {
  route: Chapter4Route
  skippedHugeBoss: boolean
  hugeBossDefeated: boolean
  remainingDistanceKm: number
}

export class Chapter5Scene extends Phaser.Scene {
  constructor() {
    super('Chapter5')
  }

  create(data: unknown): void {
    const saved = new Chapter4CheckpointStore().load()
    const entry = this.isEntry(data) ? data : undefined
    const route = entry?.route ?? saved?.route
    const bossDefeated = entry?.hugeBossDefeated ?? saved?.bossDefeated ?? false
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x141914).setOrigin(0)
    this.add.text(GAME_WIDTH / 2, 190, 'Chương 5', {
      fontFamily: 'monospace',
      fontSize: '32px',
      color: '#e5dfcd',
    }).setOrigin(0.5)
    this.add.text(
      GAME_WIDTH / 2,
      GAME_HEIGHT / 2,
      route === 'walk'
        ? `Nhánh đã chọn: đi bộ xuyên thành phố.\nHuge Boss đã được bỏ qua. Còn ${entry?.remainingDistanceKm ?? CHAPTER4_DESTINATION_DISTANCE_KM} km tới Quân Khu 18.`
        : bossDefeated
          ? `Cô: Nó không giống bất kỳ thứ gì mình từng thấy... Chắc nó mới là thứ đã điều khiển đám quái vật.\nCòn ${entry?.remainingDistanceKm ?? CHAPTER4_DESTINATION_DISTANCE_KM} km tới Quân Khu 18.`
          : 'Chưa có trạng thái hoàn thành Chương 4.',
      {
        fontFamily: 'monospace',
        fontSize: '18px',
        color: '#ffffff',
        align: 'center',
        lineSpacing: 10,
        wordWrap: { width: GAME_WIDTH - 120 },
      },
    ).setOrigin(0.5)
    const menu = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT - 58, 'Quay về menu chính', {
      fontFamily: 'monospace',
      fontSize: '17px',
      color: '#ffffff',
      backgroundColor: '#39463a',
      padding: { x: 16, y: 9 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true })
    menu.on('pointerdown', () => this.scene.start('MainMenu'))
  }

  private isEntry(value: unknown): value is Chapter5Entry {
    if (!value || typeof value !== 'object') return false
    const data = value as Record<string, unknown>
    return (
      (data.route === 'walk' || data.route === 'train') &&
      typeof data.skippedHugeBoss === 'boolean' &&
      typeof data.hugeBossDefeated === 'boolean' &&
      data.remainingDistanceKm === CHAPTER4_DESTINATION_DISTANCE_KM
    )
  }
}
