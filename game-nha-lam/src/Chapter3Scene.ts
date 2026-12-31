import Phaser from 'phaser'
import type { ChapterRunState } from './ChapterRunState'
import { isChapterRunState } from './ChapterRunState'
import { drawTemporaryMap } from './TemporaryMap'
import { Chapter3Environment } from './chapter3/Chapter3Environment'
import { Chapter3CheckpointStore, isChapter3Checkpoint } from './chapter3/Chapter3CheckpointStore'
import type { Chapter3Checkpoint } from './chapter3/Chapter3CheckpointStore'
import { Chapter3Endgame } from './chapter3/Chapter3Endgame'
import { Chapter3Progress } from './chapter3/Chapter3Progress'
import { createChapter3Systems } from './chapter3/Chapter3Systems'
import type { Chapter3Systems } from './chapter3/Chapter3Systems'
import { Chapter3Story } from './chapter3/Chapter3Story'
import {
  CAR_SPEED_KM_PER_HOUR,
  CHAPTER2_PLAYER_SPAWN_X,
  CHAPTER3_DESTINATION_DISTANCE_KM,
  GAME_HOUR_SECONDS,
  MAP_HEIGHT,
  MAP_WIDTH,
  ROAD_Y,
} from './config'
import { addAtmosphere } from './Atmosphere'
import { fadeInScene } from './SceneTransitions'
import { audioManager } from './AudioManager'

const OPENING_DIALOGUE = 'Lại về đây rồi... Mong là nhà còn đứng vững.'
const CAR_DIALOGUE = 'Cái gì vừa lướt qua vậy? Nhanh quá, mình không nhìn kịp... Xe hỏng rồi. Đành đi bộ thôi.'

export class Chapter3Scene extends Phaser.Scene {
  private player!: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody
  private systems!: Chapter3Systems
  private environment!: Chapter3Environment
  private story!: Chapter3Story
  private endgame!: Chapter3Endgame
  private readonly progress = new Chapter3Progress()
  private readonly checkpointStore = new Chapter3CheckpointStore()
  private incomingState?: ChapterRunState
  private loadedCheckpoint?: Chapter3Checkpoint
  constructor() {
    super('Chapter3')
  }
  init(data: unknown): void {
    this.incomingState = isChapterRunState(data) ? data : undefined
    this.loadedCheckpoint = isChapter3Checkpoint(data) ? data : undefined
  }
  create(): void {
    fadeInScene(this)
    audioManager.startAmbience(3)
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      audioManager.stopAmbience()
      audioManager.stopSceneAudio()
    })
    const checkpoint = this.loadedCheckpoint ??
      (!this.incomingState
        ? this.checkpointStore.load() ?? undefined
        : undefined)
    this.progress.restore(checkpoint)
    if (this.progress.chapterComplete) {
      this.scene.start('Chapter4', checkpoint?.state ?? this.incomingState)
      return
    }
    this.physics.world.setBounds(0, 0, MAP_WIDTH, MAP_HEIGHT)
    this.cameras.main.setBounds(0, 0, MAP_WIDTH, MAP_HEIGHT)
    drawTemporaryMap(this)
    addAtmosphere(this, 3)
    this.player = this.physics.add.sprite(
      checkpoint?.x ?? CHAPTER2_PLAYER_SPAWN_X,
      checkpoint?.y ?? ROAD_Y,
      'player',
    ).setCollideWorldBounds(true)
    this.cameras.main.startFollow(this.player, true, 0.12, 0.12)
    this.systems = createChapter3Systems(
      this,
      this.player,
      checkpoint?.state ?? this.incomingState,
      checkpoint?.worldItems,
      this.progress.bossDefeated,
    )
    this.environment = new Chapter3Environment(
      this,
      this.player,
      this.systems.inventory,
      checkpoint?.openedSupplyBoxes ?? [],
      this.progress.houseVisited,
      !!checkpoint,
      () => this.saveCheckpoint('progress'),
    )
    this.story = new Chapter3Story(this)
    this.story.showChapterTitle()
    if (!this.progress.openingShown && !this.progress.bossDefeated) {
      this.story.showDialogue(OPENING_DIALOGUE)
      this.progress.openingShown = true
      this.saveCheckpoint('chapter-start')
    }
    this.endgame = new Chapter3Endgame(
      this,
      this.systems,
      this.story,
      this.progress.bossDefeated,
      () => {
        this.progress.bossDefeated = true
        this.progress.remainingDistanceKm = CHAPTER3_DESTINATION_DISTANCE_KM
      },
      (stage) => this.saveCheckpoint(stage),
      () => this.continueChapter4(),
    )
  }
  update(_time: number, delta: number): void {
    if (this.progress.chapterComplete) return
    const { phone, flashlight, vehicle, inventory, monsters, boss, gun, controls } = this.systems
    const deltaSeconds = delta / 1000
    phone.update(deltaSeconds)
    if (phone.isGameOver) return
    flashlight.update()
    const vehicleMovement = vehicle.update(
      deltaSeconds,
      inventory.isOpen || monsters.isPlayerStunned,
    )
    monsters.update(deltaSeconds, vehicleMovement.isMoving)
    if (monsters.isPlayerStunned) inventory.close()
    else inventory.update(!vehicle.isNearVehicle)
    const environmentUpdate = this.environment.update(
      !inventory.isOpen &&
        !monsters.isPlayerStunned &&
        !vehicle.isDriving &&
        !vehicle.isNearVehicle,
    )
    if (environmentUpdate.dialogue) {
      this.story.showDialogue(environmentUpdate.dialogue)
      this.story.showNotice('Cô siết chặt khung ảnh trong túi rồi tiếp tục hành trình.')
    }
    if (environmentUpdate.dialogue || environmentUpdate.supplyBoxOpened) {
      this.saveCheckpoint('progress')
    }
    this.handleBossApproach()
    boss?.update(deltaSeconds)
    gun.update(deltaSeconds)
    const moving = this.movePlayer(deltaSeconds, vehicleMovement.isMoving)
    if (vehicle.isPhoneCharging) phone.chargePhone(deltaSeconds)
    if (moving.isMoving) {
      this.progress.remainingDistanceKm = Math.max(
        CHAPTER3_DESTINATION_DISTANCE_KM,
        this.progress.remainingDistanceKm -
          (moving.speedKmPerHour * deltaSeconds) / GAME_HOUR_SECONDS,
      )
    }
    this.endgame.update()
    phone.updateHud(
      this.progress.remainingDistanceKm,
      controls.sprintStatus,
      `${inventory.status}\n${gun.status} | ${this.stunStatus()} ${vehicle.status}\n${boss?.status ?? ''} ${this.environment.status}`,
    )
  }

  private handleBossApproach(): void {
    if (!this.systems.boss?.isEnteringBossArea) return
    if (!this.progress.beforeBossCheckpointSaved) {
      this.progress.beforeBossCheckpointSaved = true
      this.saveCheckpoint('before-boss')
    }
    if (this.progress.vehicleBroken) return
    this.progress.vehicleBroken = true
    this.systems.vehicle.breakDownAt(this.player.x, this.player.y)
    this.story.showDialogue(CAR_DIALOGUE)
    this.story.showLightSwipe(this.player.x, this.player.y)
    this.saveCheckpoint('progress')
  }

  private movePlayer(
    deltaSeconds: number,
    vehicleMoving: boolean,
  ): { isMoving: boolean; speedKmPerHour: number } {
    const { controls, inventory, monsters, vehicle, phone } = this.systems
    if (vehicle.isDriving) {
      controls.cancelPendingDash()
      this.player.setVelocity(0, 0)
      return {
        isMoving: vehicleMoving,
        speedKmPerHour: vehicleMoving ? CAR_SPEED_KM_PER_HOUR : 0,
      }
    }
    const movement = controls.update(
      deltaSeconds,
      !inventory.isOpen && !monsters.isPlayerStunned,
      phone.mindPercent,
    )
    this.player.setVelocity(
      movement.x * movement.speedPxPerSecond,
      movement.y * movement.speedPxPerSecond,
    )
    return { isMoving: movement.isMoving, speedKmPerHour: movement.speedKmPerHour }
  }

  private stunStatus(): string {
    return this.systems.monsters.isPlayerStunned ? this.systems.monsters.status : ''
  }

  private continueChapter4(): void {
    if (this.progress.chapterComplete) return
    const state = this.progress.runState(this.systems)
    this.progress.chapterComplete = true
    this.saveCheckpoint('chapter-complete')
    this.scene.start('Chapter4', state)
  }

  private saveCheckpoint(checkpoint: Chapter3Checkpoint['checkpoint']): void {
    if (!this.systems || !this.environment || !this.player) return
    this.progress.save(checkpoint, this.player, this.systems, this.environment)
  }
}
