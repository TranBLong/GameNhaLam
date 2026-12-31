import Phaser from 'phaser'
import { Chapter4SupplyBoxes } from './Chapter4SupplyBoxes'
import type { Chapter4Session } from './Chapter4Session'
import {
  CHAPTER4_DESTINATION_DISTANCE_KM,
  CHAPTER4_INITIAL_DISTANCE_KM,
  CHAPTER4_WALK_SEGMENT_LENGTHS_KM,
  GAME_HOUR_SECONDS,
  MAP_HEIGHT,
  MAP_WIDTH,
  ROAD_Y,
} from '../config'

const CITY_MONSTER_POSITIONS = [
  { x: 320, y: ROAD_Y - 200 }, { x: 720, y: ROAD_Y + 200 },
  { x: 1080, y: ROAD_Y - 200 }, { x: 1480, y: ROAD_Y + 200 },
  { x: 1880, y: ROAD_Y - 200 }, { x: 2280, y: ROAD_Y + 200 },
  { x: 2680, y: ROAD_Y - 200 }, { x: 3000, y: ROAD_Y + 200 },
]

// TODO: SPEC chỉ định mật độ cao nhưng không nêu số lượng hay tọa độ quái.
export class Chapter4WalkRoute {
  private boxes?: Chapter4SupplyBoxes
  private readonly keyE: Phaser.Input.Keyboard.Key
  private status = 'Đi bộ xuyên thành phố'

  constructor(private readonly run: Chapter4Session) {
    const keyboard = run.scene.input.keyboard
    if (!keyboard) throw new Error('Keyboard input is unavailable')
    this.keyE = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E)
    this.setupSegment()
  }

  beforeMovement(): boolean {
    return this.boxes?.update() ?? false
  }

  afterMovement(isMoving: boolean, speedKmPerHour: number, deltaSeconds: number): void {
    if (isMoving) {
      this.run.checkpoint.remainingDistanceKm = Math.max(
        CHAPTER4_DESTINATION_DISTANCE_KM,
        this.run.checkpoint.remainingDistanceKm -
          (speedKmPerHour * deltaSeconds) / GAME_HOUR_SECONDS,
      )
    }
    this.wrapPlayer()
    this.advanceSegments()
  }

  get hudStatus(): string {
    return this.status
  }

  destroy(): void {
    this.boxes?.destroy()
  }

  private setupSegment(): void {
    const { checkpoint, environment, systems, player } = this.run
    environment.drawCity(checkpoint.segment)
    systems.inventory.restoreWorldItems(checkpoint.worldItems)
    this.boxes?.destroy()
    this.boxes = new Chapter4SupplyBoxes(
      this.run.scene,
      player,
      systems.inventory,
      checkpoint.segment,
      checkpoint.openedSupplyBoxes,
      this.keyE,
      systems.inventory.carriedItems,
      checkpoint.worldItems,
      checkpoint.futureWorldItems,
    )
    systems.monsters.clear()
    CITY_MONSTER_POSITIONS.forEach(({ x, y }) => systems.monsters.addMonster(x, y))
  }

  private advanceSegments(): void {
    const { checkpoint, player } = this.run
    let threshold = CHAPTER4_INITIAL_DISTANCE_KM
    for (let index = 0; index <= checkpoint.segment; index += 1) {
      threshold -= CHAPTER4_WALK_SEGMENT_LENGTHS_KM[index]
    }
    if (checkpoint.remainingDistanceKm > threshold) return
    this.run.save()
    if (checkpoint.segment === CHAPTER4_WALK_SEGMENT_LENGTHS_KM.length - 1) {
      this.run.complete(false)
      return
    }
    checkpoint.segment += 1
    checkpoint.worldItems = checkpoint.futureWorldItems[checkpoint.segment]
    checkpoint.futureWorldItems[checkpoint.segment] = []
    player.setPosition(160, ROAD_Y)
    this.setupSegment()
    this.run.save()
  }

  private wrapPlayer(): void {
    const { player } = this.run
    if (player.x > MAP_WIDTH - player.displayWidth) player.x = player.displayWidth
    else if (player.x < player.displayWidth) player.x = MAP_WIDTH - player.displayWidth
    player.y = Phaser.Math.Clamp(player.y, player.displayHeight / 2, MAP_HEIGHT - player.displayHeight / 2)
  }
}
