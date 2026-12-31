import Phaser from 'phaser'
import { isChapterRunState } from './ChapterRunState'
import type { ChapterRunState } from './ChapterRunState'
import { Chapter4CheckpointStore } from './chapter4/Chapter4CheckpointStore'
import { ChapterEntryStore } from './ChapterEntryStore'
import {
  CHAPTER4_DESTINATION_DISTANCE_KM,
  CHAPTER5_SURVIVAL_SECONDS,
  GAME_WIDTH,
  MAP_HEIGHT,
  MAP_WIDTH,
  ROAD_Y,
} from './config'
import { Chapter5CheckpointStore } from './chapter5/Chapter5CheckpointStore'
import { Chapter5Ending } from './chapter5/Chapter5Ending'
import { createChapter5Systems } from './chapter5/Chapter5Systems'
import type { Chapter5Systems } from './chapter5/Chapter5Systems'
import { Chapter5Visibility } from './chapter5/Chapter5Visibility'
import { addAtmosphere } from './Atmosphere'
import { fadeInScene } from './SceneTransitions'
import { audioManager } from './AudioManager'

export class Chapter5Scene extends Phaser.Scene {
  private player!: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody
  private systems!: Chapter5Systems
  private readonly checkpointStore = new Chapter5CheckpointStore()
  private incoming?: unknown
  private timerText!: Phaser.GameObjects.Text
  private startedAt = 0
  private transitioning = false

  constructor() {
    super('Chapter5')
  }

  init(data: unknown): void {
    this.incoming = data
    this.transitioning = false
  }

  create(): void {
    fadeInScene(this)
    audioManager.startAmbience(5)
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      audioManager.stopAmbience()
      audioManager.stopSceneAudio()
    })
    const state = this.startState()
    this.checkpointStore.save(state)
    this.physics.world.setBounds(0, 0, MAP_WIDTH, MAP_HEIGHT)
    this.cameras.main.setBounds(0, 0, MAP_WIDTH, MAP_HEIGHT)
    this.drawDesert()
    addAtmosphere(this, 5)
    this.player = this.physics.add.sprite(MAP_WIDTH / 2, ROAD_Y, 'player')
      .setCollideWorldBounds(true).setDepth(4)
    this.cameras.main.startFollow(this.player, true, 0.12, 0.12)
    new Chapter5Visibility(this)
    this.systems = createChapter5Systems(
      this,
      this.player,
      state,
      () => this.scene.restart(this.checkpointStore.load()),
      () => this.transitioning,
    )
    this.add.text(GAME_WIDTH / 2, 124, 'Chương 5 – Con đường sa mạc', {
      fontFamily: 'monospace',
      fontSize: '23px',
      color: '#fff1d2',
      backgroundColor: '#3b3024',
      padding: { x: 12, y: 7 },
    }).setOrigin(0.5).setScrollFactor(0).setDepth(12)
    this.add.text(GAME_WIDTH / 2, 164, 'Sống sót cho đến khi quân đội đến!', {
      fontFamily: 'monospace',
      fontSize: '19px',
      color: '#ffffff',
      backgroundColor: '#25241f',
      padding: { x: 10, y: 6 },
    }).setOrigin(0.5).setScrollFactor(0).setDepth(12)
    this.add.text(GAME_WIDTH / 2, 239, 'Cô kiệt sức. Quân Khu 18 chỉ còn cách 1 km.', {
      fontFamily: 'monospace',
      fontSize: '15px',
      color: '#fff1d2',
    }).setOrigin(0.5).setScrollFactor(0).setDepth(12)
    this.timerText = this.add.text(GAME_WIDTH / 2, 205, '', {
      fontFamily: 'monospace',
      fontSize: '25px',
      color: '#ffe29c',
    }).setOrigin(0.5).setScrollFactor(0).setDepth(12)
    this.startedAt = performance.now()
  }

  update(_time: number, delta: number): void {
    if (this.transitioning) return
    const remaining = Math.max(
      0,
      CHAPTER5_SURVIVAL_SECONDS - (performance.now() - this.startedAt) / 1000,
    )
    this.timerText.setText(`Quân đội đến sau: ${Math.ceil(remaining)} giây`)
    const deltaSeconds = delta / 1000
    const { phone, flashlight, monsters, inventory, controls, horde, gun } = this.systems
    phone.update(deltaSeconds)
    if (phone.isGameOver) return
    if (remaining <= 0) {
      this.beginRescue()
      return
    }
    flashlight.update()
    monsters.update(deltaSeconds)
    if (monsters.isPlayerStunned) inventory.close()
    else inventory.update(false)
    const movement = controls.update(
      deltaSeconds,
      !inventory.isOpen && !monsters.isPlayerStunned,
      phone.mindPercent,
    )
    this.player.setVelocity(
      movement.x * movement.speedPxPerSecond,
      movement.y * movement.speedPxPerSecond,
    )
    horde.update(deltaSeconds)
    gun.update(deltaSeconds)
    phone.updateHud(
      CHAPTER4_DESTINATION_DISTANCE_KM,
      controls.sprintStatus,
      `${inventory.status}\n${gun.status} | Bầy Obsidian đang áp sát`,
    )
  }

  private startState(): ChapterRunState {
    if (isChapterRunState(this.incoming)) return this.incoming
    if (this.incoming && typeof this.incoming === 'object') {
      const embedded = (this.incoming as Record<string, unknown>).state
      if (isChapterRunState(embedded)) return embedded
    }
    const saved = this.checkpointStore.load()
    if (saved) return saved
    const entry = new ChapterEntryStore().load(5)
    if (entry) return entry
    const chapter4 = new Chapter4CheckpointStore().load()
    if (chapter4?.phase === 'complete') return chapter4.state
    throw new Error('Không tìm thấy trạng thái kết thúc Chương 4 để bắt đầu Chương 5.')
  }

  private drawDesert(): void {
    const ground = this.add.graphics().setDepth(-2)
    ground.fillStyle(0xb18c55)
    ground.fillRect(0, 0, MAP_WIDTH, MAP_HEIGHT)
    ground.fillStyle(0x74644d)
    ground.fillRect(0, ROAD_Y - 92, MAP_WIDTH, 184)
    ground.fillStyle(0x968064)
    ground.fillRect(0, ROAD_Y - 98, MAP_WIDTH, 6)
    ground.fillRect(0, ROAD_Y + 92, MAP_WIDTH, 6)
    ground.lineStyle(3, 0xd4bd88, 0.8)
    for (let x = 40; x < MAP_WIDTH; x += 150) {
      ground.lineBetween(x, ROAD_Y, x + 70, ROAD_Y)
    }
    ground.fillStyle(0x927340, 0.7)
    for (let x = 120; x < MAP_WIDTH; x += 360) {
      this.add.image(x, ROAD_Y - 220, 'rock').setDepth(-1).setScale(1.1)
      this.add.image(x + 160, ROAD_Y + 245, 'rock').setDepth(-1).setScale(1.35)
    }
  }

  private beginRescue(): void {
    if (this.transitioning) return
    this.transitioning = true
    this.player.setVelocity(0, 0)
    this.systems.phone.stopMusic()
    new Chapter5Ending(this).start(this.systems.horde)
  }

}
