import Phaser from 'phaser'
import { audioManager } from '../AudioManager'
import {
  CAR_FUEL_TANK_LITERS,
  CAR_REFUEL_HOLD_SECONDS,
  FUEL_CAN_CAPACITY_LITERS,
  ROAD_Y,
} from '../config'
import { driveVehicle } from './VehicleDriving'

export type VehicleMovement = { isMoving: boolean; speedKmPerHour: number }
export type VehicleState = { fuelLiters: number; isInCar: boolean; isBroken?: boolean }

export class VehicleSystem {
  private readonly car: Phaser.GameObjects.Image
  private readonly brokenParts: Phaser.GameObjects.Rectangle[] = []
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
  private isBroken = false
  private message = ''

  constructor(
    private readonly scene: Phaser.Scene,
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
    this.car = scene.add.image(
      player.x + player.displayWidth * 2,
      ROAD_Y,
      'vehicle',
    ).setDepth(2)
    let shouldBreakDown = false
    if (initialState) {
      this.fuelLiters = initialState.fuelLiters
      shouldBreakDown = initialState.isBroken ?? false
      if (initialState.isInCar) {
        this.isInCar = true
        this.car.setPosition(this.player.x, this.player.y)
        this.player.setVisible(false).setPosition(this.car.x, this.car.y)
      }
    }
    if (shouldBreakDown) this.breakDownAt(this.player.x, this.player.y)
  }

  get state(): VehicleState {
    return {
      fuelLiters: this.fuelLiters,
      isInCar: this.isInCar,
      isBroken: this.isBroken,
    }
  }
  get isDriving(): boolean {
    return this.isInCar
  }
  get isNearVehicle(): boolean {
    return !this.isBroken && (this.isInCar ||
      Phaser.Math.Distance.Between(this.player.x, this.player.y, this.car.x, this.car.y) <=
        this.player.displayWidth / 2 + this.car.displayWidth / 2)
  }
  get isPhoneCharging(): boolean {
    return !this.isBroken && this.isInCar && this.fuelLiters > 0
  }
  get status(): string {
    if (this.isBroken) return 'Xe đã bị hỏng'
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
    if (this.isBroken) {
      this.wasEPressed = this.keyE.isDown
      return { isMoving: false, speedKmPerHour: 0 }
    }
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
    audioManager.playSfx('vehicle', 500)
    this.message = 'Đã đổ một can xăng'
  }
  private enterCar(): void {
    audioManager.playSfx('vehicle', 500)
    this.isInCar = true
    this.player.setVisible(false).setVelocity(0, 0)
    this.player.setPosition(this.car.x, this.car.y)
  }
  breakDownAt(x: number, y: number): void {
    if (this.isBroken) return
    audioManager.playSfx('monsterAttack', 1000)
    this.isBroken = true
    this.interactionActive = false
    this.car.setPosition(x, y)
    const halfWidth = this.car.displayWidth / 2
    const height = this.car.displayHeight
    if (this.isInCar) {
      this.isInCar = false
      this.player.setVisible(true).setVelocity(0, 0).setPosition(x, y)
    }
    this.car.destroy()
    this.brokenParts.push(
      this.scene.add.rectangle(x - halfWidth / 2, y, halfWidth, height, 0x526a7a)
        .setDepth(2).setAngle(-8),
      this.scene.add.rectangle(x + halfWidth / 2, y, halfWidth, height, 0x526a7a)
        .setDepth(2).setAngle(8),
    )
  }
  private exitCar(): void {
    audioManager.playSfx('vehicle', 500)
    this.isInCar = false
    this.player.setVisible(true).setVelocity(0, 0)
    this.player.setPosition(
      this.car.x,
      this.car.y + this.car.displayHeight / 2 + this.player.displayHeight / 2,
    )
  }
  private drive(deltaSeconds: number, controlsBlocked: boolean): VehicleMovement {
    const result = driveVehicle(
      this.car,
      this.player,
      { w: this.keyW, a: this.keyA, s: this.keyS, d: this.keyD },
      deltaSeconds,
      controlsBlocked,
      this.fuelLiters,
    )
    this.fuelLiters = result.fuelLiters
    return result.movement
  }
}
