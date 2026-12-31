import Phaser from 'phaser'
import type { ChapterRunState } from './ChapterRunState'
import { isChapterRunState } from './ChapterRunState'
import { Chapter2Environment } from './chapter2/Chapter2Environment'
import { createChapter2Systems } from './chapter2/Chapter2Systems'
import type { Chapter2Systems } from './chapter2/Chapter2Systems'
import { drawTemporaryMap } from './TemporaryMap'
import { ProgressStore } from './ProgressStore'
import { ChapterEntryStore } from './ChapterEntryStore'
import {
  Chapter2CheckpointStore,
  isChapter2Checkpoint,
} from './chapter2/Chapter2CheckpointStore'
import type { Chapter2Checkpoint } from './chapter2/Chapter2CheckpointStore'
import {
  CHAPTER2_DESTINATION_DISTANCE_KM,
  CHAPTER2_INITIAL_DISTANCE_KM,
  CHAPTER2_PLAYER_SPAWN_X,
  GAME_HEIGHT,
  GAME_HOUR_SECONDS,
  GAME_WIDTH,
  MAP_HEIGHT,
  MAP_WIDTH,
  ROAD_Y,
} from './config'
import { addAtmosphere } from './Atmosphere'
import { fadeInScene } from './SceneTransitions'
import { audioManager } from './AudioManager'

export class Chapter2Scene extends Phaser.Scene {
  private player!: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody
  private systems!: Chapter2Systems
  private environment!: Chapter2Environment
  private readonly checkpointStore = new Chapter2CheckpointStore()
  private incomingState?: ChapterRunState
  private loadedCheckpoint?: Chapter2Checkpoint
  private remainingDistanceKm = CHAPTER2_INITIAL_DISTANCE_KM
  private bossCheckpointSaved = false
  private chapterComplete = false
  private transitionStarted = false

  constructor() {
    super('Chapter2')
  }

  init(data: unknown): void {
    this.incomingState = isChapterRunState(data) ? data : undefined
    this.loadedCheckpoint = isChapter2Checkpoint(data) ? data : undefined
  }

  create(): void {
    fadeInScene(this)
    audioManager.startAmbience(2)
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      audioManager.stopAmbience()
      audioManager.stopSceneAudio()
    })
    this.transitionStarted = false
    if (this.incomingState) new ProgressStore().complete(1)
    if (!this.incomingState && !this.loadedCheckpoint) {
      this.loadedCheckpoint = this.checkpointStore.load() ?? undefined
    }
    const savedState = this.loadedCheckpoint?.state ?? this.incomingState
    this.remainingDistanceKm =
      this.loadedCheckpoint?.remainingDistanceKm ?? CHAPTER2_INITIAL_DISTANCE_KM
    this.bossCheckpointSaved =
      this.loadedCheckpoint?.checkpoint === 'before-boss' ||
      this.loadedCheckpoint?.checkpoint === 'chapter-complete'
    this.chapterComplete = this.loadedCheckpoint?.checkpoint === 'chapter-complete'
    this.physics.world.setBounds(0, 0, MAP_WIDTH, MAP_HEIGHT)
    this.cameras.main.setBounds(0, 0, MAP_WIDTH, MAP_HEIGHT)
    drawTemporaryMap(this)
    addAtmosphere(this, 2)
    this.player = this.physics.add.sprite(
      this.loadedCheckpoint?.x ?? CHAPTER2_PLAYER_SPAWN_X,
      this.loadedCheckpoint?.y ?? ROAD_Y,
      'player',
    )
    this.player.setCollideWorldBounds(true)
    this.cameras.main.startFollow(this.player, true, 0.12, 0.12)
    this.environment = new Chapter2Environment(this)
    this.systems = createChapter2Systems(
      this,
      this.player,
      savedState,
      this.loadedCheckpoint?.worldItems,
    )
    this.events.once('boss-defeated', () => this.finishChapter())
    if (this.chapterComplete) this.showChapterComplete()
    if (!this.loadedCheckpoint) this.saveCheckpoint('chapter-start')
  }

  update(_time: number, delta: number): void {
    const { phone, flashlight, vehicle, inventory, monsters, boss, gun, controls } = this.systems
    if (phone.isGameOver || this.chapterComplete) return
    phone.update(delta / 1000)
    if (phone.isGameOver) return
    const deltaSeconds = delta / 1000
    flashlight.update()
    const vehicleMovement = vehicle.update(
      deltaSeconds,
      inventory.isOpen || monsters.isPlayerStunned,
    )
    monsters.update(deltaSeconds, vehicleMovement.isMoving)
    if (!this.bossCheckpointSaved && boss.isEnteringBossArea) {
      this.bossCheckpointSaved = true
      this.saveCheckpoint('before-boss')
    }
    boss.update(deltaSeconds)
    if (monsters.isPlayerStunned) inventory.close()
    else inventory.update(!vehicle.isNearVehicle)
    gun.update(deltaSeconds)
    let isMoving = vehicleMovement.isMoving
    let speedKmPerHour = vehicleMovement.speedKmPerHour
    if (vehicle.isDriving) {
      controls.cancelPendingDash()
      this.player.setVelocity(0, 0)
    } else {
      const movement = controls.update(
        deltaSeconds,
        !inventory.isOpen && !monsters.isPlayerStunned,
        phone.mindPercent,
      )
      this.player.setVelocity(
        movement.x * movement.speedPxPerSecond,
        movement.y * movement.speedPxPerSecond,
      )
      isMoving = movement.isMoving
      speedKmPerHour = movement.speedKmPerHour
    }
    if (vehicle.isPhoneCharging) phone.chargePhone(deltaSeconds)
    if (isMoving) {
      this.remainingDistanceKm = Math.max(
        CHAPTER2_DESTINATION_DISTANCE_KM,
        this.remainingDistanceKm - (speedKmPerHour * deltaSeconds) / GAME_HOUR_SECONDS,
      )
    }
    const thought = this.environment.getNearbyThought(this.player)
    phone.updateHud(
      this.remainingDistanceKm,
      controls.sprintStatus,
      `${inventory.status}\n${gun.status} | ${monsters.status}\n${vehicle.status} ${boss.status} | ${flashlight.status}\n${thought}`,
    )
  }

  private saveCheckpoint(checkpoint: Chapter2Checkpoint['checkpoint']): void {
    const state: ChapterRunState = {
      phone: this.systems.phone.state,
      gun: this.systems.gun.state,
      inventory: this.systems.inventory.carriedItems,
      vehicle: this.systems.vehicle.state,
    }
    this.checkpointStore.save({
      checkpoint,
      x: this.player.x,
      y: this.player.y,
      remainingDistanceKm: this.remainingDistanceKm,
      state,
      worldItems: this.systems.inventory.remainingWorldItems,
    })
    if (checkpoint === 'chapter-start') {
      new ChapterEntryStore().saveIfMissing(2, this.incomingState ?? state)
    }
  }

  private finishChapter(): void {
    this.chapterComplete = true
    new ProgressStore().complete(2)
    this.player.setVelocity(0, 0)
    this.saveCheckpoint('chapter-complete')
    this.showChapterComplete()
  }

  private showChapterComplete(): void {
    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 36, 'Hết Chương 2', {
      fontFamily: 'monospace',
      fontSize: '22px',
      color: '#ffffff',
      backgroundColor: '#171b20',
      padding: { x: 16, y: 10 },
    }).setOrigin(0.5).setScrollFactor(0).setDepth(40)
    const continueButton = this.add.text(
      GAME_WIDTH / 2,
      GAME_HEIGHT / 2 + 24,
      'Tiếp tục Chương 3',
      {
        fontFamily: 'monospace',
        fontSize: '18px',
        color: '#ffffff',
        backgroundColor: '#315b46',
        padding: { x: 16, y: 10 },
      },
    ).setOrigin(0.5).setScrollFactor(0).setDepth(41).setInteractive({ useHandCursor: true })
    continueButton.on('pointerdown', () => {
      if (this.transitionStarted) return
      this.transitionStarted = true
      const state: ChapterRunState = {
        phone: this.systems.phone.state,
        gun: this.systems.gun.state,
        inventory: this.systems.inventory.carriedItems,
        vehicle: this.systems.vehicle.state,
      }
      this.scene.start('Chapter3', state)
    })
    continueButton.on('pointerover', () => continueButton.setBackgroundColor('#47785d'))
    continueButton.on('pointerout', () => continueButton.setBackgroundColor('#315b46'))
  }
}
