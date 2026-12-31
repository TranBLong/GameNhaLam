import Phaser from 'phaser'
import { InventorySystem } from './chapter1/InventorySystem'
import { GunSystem } from './chapter1/GunSystem'
import { MonsterSystem } from './chapter1/MonsterSystem'
import { FlashlightSystem } from './chapter1/FlashlightSystem'
import { PhoneSystem } from './chapter1/PhoneSystem'
import { PlayerControls } from './chapter1/PlayerControls'
import { VehicleSystem } from './chapter1/VehicleSystem'
import { CheckpointStore, type CheckpointName } from './chapter1/CheckpointStore'
import { showChapterEnding } from './chapter1/ChapterEnding'
import { WeakestBoss } from './chapter1/WeakestBoss'
import { TutorialSystem } from './chapter1/TutorialSystem'
import type { ChapterRunState } from './ChapterRunState'
import { drawTemporaryMap } from './TemporaryMap'
import { CHAPTER1_DESTINATION_DISTANCE_KM, CHAPTER1_INITIAL_DISTANCE_KM, CHAPTER1_PLAYER_SPAWN_X, CHAPTER_EXIT_MARGIN_PLAYER_WIDTHS, FOOD_HP_RESTORE, GAME_HOUR_SECONDS, MAP_HEIGHT, MAP_WIDTH, ROAD_HEIGHT, ROAD_Y } from './config'
import { addAtmosphere } from './Atmosphere'
import { fadeInScene } from './SceneTransitions'
import { audioManager } from './AudioManager'

export class Chapter1Scene extends Phaser.Scene {
  private player!: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody
  private controls!: PlayerControls
  private phone!: PhoneSystem
  private gun!: GunSystem
  private inventory!: InventorySystem
  private monster!: MonsterSystem
  private vehicle!: VehicleSystem
  private boss!: WeakestBoss
  private flashlight!: FlashlightSystem
  private tutorial!: TutorialSystem
  private checkpointStore!: CheckpointStore
  private firstMonsterDefeated = false
  private bossCheckpointSaved = false
  private bossDefeated = false
  private remainingDistanceKm = CHAPTER1_INITIAL_DISTANCE_KM

  constructor() {
    super('Chapter1')
  }
  create(): void {
    fadeInScene(this)
    audioManager.startAmbience(1)
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      audioManager.stopAmbience()
      audioManager.stopSceneAudio()
    })
    this.checkpointStore = new CheckpointStore()
    const checkpoint = this.checkpointStore.load()
    this.firstMonsterDefeated = checkpoint?.firstMonsterDefeated ?? false
    this.bossCheckpointSaved = checkpoint?.checkpoint === 'before-boss'
    this.bossDefeated = false
    this.remainingDistanceKm = checkpoint?.remainingDistanceKm ?? CHAPTER1_INITIAL_DISTANCE_KM
    this.physics.world.setBounds(0, 0, MAP_WIDTH, MAP_HEIGHT)
    this.cameras.main.setBounds(0, 0, MAP_WIDTH, MAP_HEIGHT)
    drawTemporaryMap(this)
    addAtmosphere(this, 1)
    this.player = this.physics.add.sprite(
      CHAPTER1_PLAYER_SPAWN_X,
      ROAD_Y,
      'player',
    )
    this.player.setCollideWorldBounds(true)
    this.cameras.main.startFollow(this.player, true, 0.12, 0.12)

    this.controls = new PlayerControls(this, this.player)
    this.tutorial = new TutorialSystem(this)
    this.phone = new PhoneSystem(
      this,
      this.player,
      () =>
        (this.inventory?.isOpen ?? false) ||
        this.tutorial.isOpen ||
        (this.monster?.isPlayerStunned ?? false),
    )
    this.gun = new GunSystem(
      this,
      this.player,
      () => this.inventory?.consumeAmmoMagazine() ?? false,
      () =>
        (this.inventory?.isOpen ?? false) ||
        this.tutorial.isOpen ||
        (this.monster?.isPlayerStunned ?? false),
      () => this.phone?.isGameOver ?? false,
    )
    this.inventory = new InventorySystem(
      this,
      this.player,
      () => this.phone.heal(FOOD_HP_RESTORE),
      () => this.gun.pickup(),
      () => this.gun.drop(),
    )
    this.monster = new MonsterSystem(
      this,
      this.player,
      this.phone,
      this.firstMonsterDefeated,
    )
    this.vehicle = new VehicleSystem(
      this,
      this.player,
      () => this.inventory?.hasFuelCan ?? false,
      () => this.inventory?.consumeFuelCan() ?? false,
    )
    this.boss = new WeakestBoss(
      this,
      this.player,
      this.phone,
      (duration) => this.monster.applyStun(duration),
    )
    this.flashlight = new FlashlightSystem(this, this.player)
    this.inventory.scatterChapterItems()
    this.inventory.placeGunNearPlayer()
    this.events.once('monster-defeated', () => this.saveAfterFirstMonster())
    this.events.once('boss-defeated', () => {
      this.bossDefeated = true
      this.player.setVelocity(0, 0)
      showChapterEnding(this)
    })
    if (!checkpoint) this.saveCheckpoint('chapter-start')
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.events.off('monster-defeated').off('boss-defeated'))
  }

  update(_time: number, delta: number): void {
    if (this.tutorial.isOpen || this.phone.isGameOver) {
      return
    }
    this.phone.update(delta / 1000)
    if (this.phone.isGameOver) {
      return
    }

    const deltaSeconds = delta / 1000
    this.flashlight.update()
    const vehicleMovement = this.vehicle.update(
      deltaSeconds,
      this.inventory.isOpen || this.monster.isPlayerStunned,
    )
    this.monster.update(deltaSeconds, vehicleMovement.isMoving)
    if (!this.bossCheckpointSaved && this.boss.isEnteringBossArea) {
      this.bossCheckpointSaved = true
      this.saveCheckpoint('before-boss')
    }
    this.boss.update(deltaSeconds)
    if (
      this.bossDefeated &&
      this.player.x >= MAP_WIDTH - this.player.displayWidth * CHAPTER_EXIT_MARGIN_PLAYER_WIDTHS
    ) {
      const state: ChapterRunState = {
        phone: this.phone.state,
        gun: this.gun.state,
        inventory: this.inventory.carriedItems,
        vehicle: this.vehicle.state,
      }
      this.scene.start('Chapter2', state)
      return
    }
    if (this.monster.isPlayerStunned) {
      this.inventory.close()
    } else {
      this.inventory.update(!this.vehicle.isNearVehicle)
    }
    this.gun.update(deltaSeconds)
    let isMoving = vehicleMovement.isMoving
    let speedKmPerHour = vehicleMovement.speedKmPerHour
    if (this.vehicle.isDriving) {
      this.controls.cancelPendingDash()
      this.player.setVelocity(0, 0)
    } else {
      const movement = this.controls.update(
        deltaSeconds,
        !this.inventory.isOpen && !this.monster.isPlayerStunned,
        this.phone.mindPercent,
      )
      this.player.setVelocity(movement.x * movement.speedPxPerSecond, movement.y * movement.speedPxPerSecond)
      isMoving = movement.isMoving
      speedKmPerHour = movement.speedKmPerHour
    }
    if (this.vehicle.isPhoneCharging) {
      this.phone.chargePhone(deltaSeconds)
    }
    if (isMoving) {
      this.remainingDistanceKm = Math.max(
        CHAPTER1_DESTINATION_DISTANCE_KM,
        this.remainingDistanceKm -
          (speedKmPerHour * deltaSeconds) / GAME_HOUR_SECONDS,
      )
    }
    this.phone.updateHud(
      this.remainingDistanceKm,
      this.controls.sprintStatus,
      `${this.inventory.status}\n${this.gun.status} | ${this.monster.status}\n${this.vehicle.status} ${this.boss.status} | ${this.flashlight.status}`,
    )
  }

  private saveAfterFirstMonster(): void {
    this.firstMonsterDefeated = true
    this.saveCheckpoint('after-first-monster')
  }

  private saveCheckpoint(checkpoint: CheckpointName): void {
    this.checkpointStore.save({
      checkpoint,
      x: this.player.x,
      y: this.player.y,
      remainingDistanceKm: this.remainingDistanceKm,
      firstMonsterDefeated: this.firstMonsterDefeated,
    })
  }
}
