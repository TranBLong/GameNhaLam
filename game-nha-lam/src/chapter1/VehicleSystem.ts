import Phaser from 'phaser'
import {
  CAR_FUEL_TANK_LITERS,
  CAR_SPEED_KM_PER_HOUR,
  CAR_SPEED_PX_PER_SECOND,
  CAR_REFUEL_HOLD_SECONDS,
  FUEL_CAN_CAPACITY_LITERS,
  FUEL_DRAIN_PER_1_KM,
  GAME_HOUR_SECONDS,
  MAP_WIDTH,
  ROAD_HEIGHT,
  ROAD_Y,
} from '../config'

export type VehicleMovement = { isMoving: boolean; speedKmPerHour: number }
export type VehicleState = { fuelLiters: number; isInCar: boolean }

export class VehicleSystem {
  private readonly car: Phaser.GameObjects.Rectangle
  private readonly keyE: Phaser.Input.Keyboard.Key
  private readonly keyW: Phaser.Input.Keyboard.Key
  private readonly keyA: Phaser.Input.Keyboard.Key
  private readonly keyS: Phaser.Input.Keyboard.Key
  private readonly keyD: Phaser.Input.Keyboard.Key
  private wasEPressed = false
  private interactionActive = false
  private interactionSeconds = 0
  private refuelCompleted = false
  private fuelLiters = 0
  private isInCar = false
  private message = ''

  constructor(
    scene: Phaser.Scene,
    private readonly player: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody,
    private readonly hasFuelCan: () => boolean,
    private readonly consumeFuelCan: () => boolean,
    initialState?: VehicleState,
  ) {
    const keyboard = scene.input.keyboard
    if (!keyboard) throw new Error('Keyboard input is unavailable')
    this.keyE = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E)
    this.keyW = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W)
    this.keyA = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A)
    this.keyS = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S)
    this.keyD = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D)
    // TODO: specify car's chapter location in SPEC.md.
    this.car = scene.add.rectangle(
      player.x + player.displayWidth * 2,
      ROAD_Y,
      player.displayWidth * 2,
      player.displayHeight,
      0x526a7a,
    ).setDepth(2)
    if (initialState) {
      this.fuelLiters = initialState.fuelLiters
      if (initialState.isInCar) {
        this.isInCar = true
        this.car.setPosition(this.player.x, this.player.y)
        this.player.setVisible(false).setPosition(this.car.x, this.car.y)
      }
    }
  }

  get state(): VehicleState {
    return { fuelLiters: this.fuelLiters, isInCar: this.isInCar }
  }

  get isDriving(): boolean {
    return this.isInCar
  }

  get isNearVehicle(): boolean {
    return this.isInCar ||
      Phaser.Math.Distance.Between(this.player.x, this.player.y, this.car.x, this.car.y) <=
        this.player.displayWidth / 2 + this.car.displayWidth / 2
  }

  get isPhoneCharging(): boolean {
    return this.isInCar && this.fuelLiters > 0
  }

  get status(): string {
    if (this.isInCar) return `Đang trên xe: ${this.fuelLiters.toFixed(1)} / ${CAR_FUEL_TANK_LITERS} L | E xuống xe`
    if (this.refuelCompleted) return `${this.message} | Xe: ${this.fuelLiters.toFixed(1)} L`
    if (this.interactionActive && !this.refuelCompleted) {
      return this.hasFuelCan()
        ? `Giữ E đổ xăng: ${this.interactionSeconds.toFixed(1)} / ${CAR_REFUEL_HOLD_SECONDS} s`
        : 'Thả E để lên xe'
    }
    if (this.isNearVehicle) {
      return `E lên xe | Giữ E ${CAR_REFUEL_HOLD_SECONDS} s đổ một can`
    }
    return `Xe: ${this.fuelLiters.toFixed(1)} / ${CAR_FUEL_TANK_LITERS} L`
  }

  update(deltaSeconds: number, controlsBlocked: boolean): VehicleMovement {
    const pressed = this.keyE.isDown
    if (this.isInCar) {
      if (pressed && !this.wasEPressed && !controlsBlocked) this.exitCar()
      this.wasEPressed = pressed
      return this.isInCar ? this.drive(deltaSeconds, controlsBlocked) : { isMoving: false, speedKmPerHour: 0 }
    }

    if (this.interactionActive && pressed && !this.isNearVehicle) {
      this.interactionActive = false
    }
    if (!controlsBlocked && this.isNearVehicle) {
      if (pressed && !this.wasEPressed) {
        this.interactionActive = true
        this.interactionSeconds = 0
        this.refuelCompleted = false
      }
      if (pressed && this.interactionActive) this.updateRefueling(deltaSeconds)
      if (!pressed && this.wasEPressed && this.interactionActive) {
        if (!this.refuelCompleted && this.isNearVehicle) this.enterCar()
        this.interactionActive = false
      }
    } else if (!pressed) {
      this.interactionActive = false
    }
    this.wasEPressed = pressed
    return { isMoving: false, speedKmPerHour: 0 }
  }

  private updateRefueling(deltaSeconds: number): void {
    if (
      this.refuelCompleted ||
      !this.hasFuelCan() ||
      this.fuelLiters >= CAR_FUEL_TANK_LITERS
    ) {
      return
    }
    this.interactionSeconds += deltaSeconds
    if (this.interactionSeconds < CAR_REFUEL_HOLD_SECONDS || !this.consumeFuelCan()) {
      return
    }
    this.fuelLiters += Math.min(
      FUEL_CAN_CAPACITY_LITERS,
      CAR_FUEL_TANK_LITERS - this.fuelLiters,
    )
    this.refuelCompleted = true
    this.message = 'Đã đổ một can xăng'
  }

  private enterCar(): void {
    this.isInCar = true
    this.player.setVisible(false).setVelocity(0, 0)
    this.player.setPosition(this.car.x, this.car.y)
  }

  private exitCar(): void {
    this.isInCar = false
    this.player.setVisible(true).setVelocity(0, 0)
    this.player.setPosition(
      this.car.x,
      this.car.y + this.car.displayHeight / 2 + this.player.displayHeight / 2,
    )
  }

  private drive(deltaSeconds: number, controlsBlocked: boolean): VehicleMovement {
    if (controlsBlocked || this.fuelLiters <= 0) {
      return { isMoving: false, speedKmPerHour: 0 }
    }
    const direction = new Phaser.Math.Vector2(
      Number(this.keyD.isDown) - Number(this.keyA.isDown),
      Number(this.keyS.isDown) - Number(this.keyW.isDown),
    )
    if (direction.lengthSq() === 0) return { isMoving: false, speedKmPerHour: 0 }
    direction.normalize()
    const previousX = this.car.x
    const previousY = this.car.y
    this.car.x = Phaser.Math.Clamp(
      this.car.x + direction.x * CAR_SPEED_PX_PER_SECOND * deltaSeconds,
      this.car.displayWidth / 2,
      MAP_WIDTH - this.car.displayWidth / 2,
    )
    this.car.y = Phaser.Math.Clamp(
      this.car.y + direction.y * CAR_SPEED_PX_PER_SECOND * deltaSeconds,
      ROAD_Y - ROAD_HEIGHT / 2 + this.car.displayHeight / 2,
      ROAD_Y + ROAD_HEIGHT / 2 - this.car.displayHeight / 2,
    )
    this.player.setPosition(this.car.x, this.car.y)
    const isMoving = this.car.x !== previousX || this.car.y !== previousY
    if (isMoving) {
      this.fuelLiters = Math.max(
        0,
        this.fuelLiters -
          ((CAR_SPEED_KM_PER_HOUR * deltaSeconds) / GAME_HOUR_SECONDS) *
            FUEL_DRAIN_PER_1_KM,
      )
    }
    return { isMoving, speedKmPerHour: isMoving ? CAR_SPEED_KM_PER_HOUR : 0 }
  }
}
