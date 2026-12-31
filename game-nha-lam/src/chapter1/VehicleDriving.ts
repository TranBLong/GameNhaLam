import Phaser from 'phaser'
import {
  CAR_SPEED_KM_PER_HOUR,
  CAR_SPEED_PX_PER_SECOND,
  FUEL_DRAIN_PER_1_KM,
  GAME_HOUR_SECONDS,
  MAP_WIDTH,
  ROAD_HEIGHT,
  ROAD_Y,
} from '../config'
import type { VehicleMovement } from './VehicleSystem'

type VehicleKeys = Record<'w' | 'a' | 's' | 'd', Phaser.Input.Keyboard.Key>

export function driveVehicle(
  car: Phaser.GameObjects.Rectangle,
  player: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody,
  keys: VehicleKeys,
  deltaSeconds: number,
  controlsBlocked: boolean,
  fuelLiters: number,
): { movement: VehicleMovement; fuelLiters: number } {
  if (controlsBlocked || fuelLiters <= 0) {
    return { movement: { isMoving: false, speedKmPerHour: 0 }, fuelLiters }
  }
  const direction = new Phaser.Math.Vector2(
    Number(keys.d.isDown) - Number(keys.a.isDown),
    Number(keys.s.isDown) - Number(keys.w.isDown),
  )
  if (direction.lengthSq() === 0) {
    return { movement: { isMoving: false, speedKmPerHour: 0 }, fuelLiters }
  }
  direction.normalize()
  const previousX = car.x
  const previousY = car.y
  car.x = Phaser.Math.Clamp(
    car.x + direction.x * CAR_SPEED_PX_PER_SECOND * deltaSeconds,
    car.displayWidth / 2,
    MAP_WIDTH - car.displayWidth / 2,
  )
  car.y = Phaser.Math.Clamp(
    car.y + direction.y * CAR_SPEED_PX_PER_SECOND * deltaSeconds,
    ROAD_Y - ROAD_HEIGHT / 2 + car.displayHeight / 2,
    ROAD_Y + ROAD_HEIGHT / 2 - car.displayHeight / 2,
  )
  player.setPosition(car.x, car.y)
  const isMoving = car.x !== previousX || car.y !== previousY
  if (isMoving) {
    fuelLiters = Math.max(
      0,
      fuelLiters -
        ((CAR_SPEED_KM_PER_HOUR * deltaSeconds) / GAME_HOUR_SECONDS) *
          FUEL_DRAIN_PER_1_KM,
    )
  }
  return {
    movement: { isMoving, speedKmPerHour: isMoving ? CAR_SPEED_KM_PER_HOUR : 0 },
    fuelLiters,
  }
}
