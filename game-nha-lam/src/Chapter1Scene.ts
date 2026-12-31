import Phaser from 'phaser'
import { InventorySystem } from './chapter1/InventorySystem'
import { PhoneSystem } from './chapter1/PhoneSystem'
import { PlayerControls } from './chapter1/PlayerControls'
import {
  CHAPTER1_DESTINATION_DISTANCE_KM,
  CHAPTER1_INITIAL_DISTANCE_KM,
  FOOD_HP_RESTORE,
  GAME_HOUR_SECONDS,
  MAP_HEIGHT,
  MAP_WIDTH,
  ROAD_HEIGHT,
  ROAD_Y,
} from './config'

export class Chapter1Scene extends Phaser.Scene {
  private player!: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody
  private controls!: PlayerControls
  private phone!: PhoneSystem
  private inventory!: InventorySystem
  private remainingDistanceKm = CHAPTER1_INITIAL_DISTANCE_KM

  constructor() {
    super('Chapter1')
  }

  create(): void {
    this.remainingDistanceKm = CHAPTER1_INITIAL_DISTANCE_KM
    this.physics.world.setBounds(0, 0, MAP_WIDTH, MAP_HEIGHT)
    this.cameras.main.setBounds(0, 0, MAP_WIDTH, MAP_HEIGHT)
    this.drawTemporaryMap()
    this.player = this.physics.add.sprite(160, ROAD_Y, 'player')
    this.player.setCollideWorldBounds(true)
    this.cameras.main.startFollow(this.player, true, 0.12, 0.12)

    this.controls = new PlayerControls(this, this.player)
    this.phone = new PhoneSystem(
      this,
      this.player,
      () => this.inventory?.isOpen ?? false,
    )
    this.inventory = new InventorySystem(
      this,
      this.player,
      () => this.phone.heal(FOOD_HP_RESTORE),
    )
    this.inventory.scatterChapterItems()
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.player.setVelocity(0))
  }

  update(_time: number, delta: number): void {
    if (this.phone.isGameOver) {
      return
    }
    this.phone.update(delta / 1000)
    if (this.phone.isGameOver) {
      return
    }

    this.inventory.update()
    const movement = this.controls.update(
      delta / 1000,
      !this.inventory.isOpen,
      this.phone.mindPercent,
    )
    this.player.setVelocity(
      movement.x * movement.speedPxPerSecond,
      movement.y * movement.speedPxPerSecond,
    )
    if (movement.isMoving) {
      this.remainingDistanceKm = Math.max(
        CHAPTER1_DESTINATION_DISTANCE_KM,
        this.remainingDistanceKm -
          (movement.speedKmPerHour * delta) / 1000 / GAME_HOUR_SECONDS,
      )
    }
    this.phone.updateHud(
      this.remainingDistanceKm,
      this.controls.sprintStatus,
      this.inventory.status,
    )
  }

  private drawTemporaryMap(): void {
    this.add
      .rectangle(MAP_WIDTH / 2, MAP_HEIGHT / 2, MAP_WIDTH, MAP_HEIGHT, 0x263629)
      .setDepth(-2)
    this.add
      .rectangle(MAP_WIDTH / 2, ROAD_Y, MAP_WIDTH, ROAD_HEIGHT, 0x3d3d3d)
      .setDepth(-1)
    for (let x = 40; x < MAP_WIDTH; x += 160) {
      this.add.rectangle(x, ROAD_Y, 72, 6, 0xf4d35e).setDepth(0)
    }
    for (let x = 200; x < MAP_WIDTH; x += 400) {
      this.add.image(x, ROAD_Y - 160, 'road-marker').setDepth(0)
    }
  }
}
