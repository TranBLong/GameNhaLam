import Phaser from 'phaser'
import { audioManager } from '../AudioManager'
import {
  DASH_COOLDOWN_SECONDS,
  DASH_DISTANCE_PX,
  MAP_HEIGHT,
  MAP_WIDTH,
  MIND_BLUR_PERCENT,
  MIND_CONTROL_DELAY_SECONDS,
  PLAYER_RUN_SPEED_PX_PER_SECOND,
  PLAYER_SPEED_PX_PER_SECOND,
  RUN_SPEED_KM_PER_HOUR,
  SPRINT_COOLDOWN_SECONDS,
  SPRINT_MAX_SECONDS,
  WALK_SPEED_KM_PER_HOUR,
} from '../config'

type Movement = {
  x: number
  y: number
  isMoving: boolean
  speedPxPerSecond: number
  speedKmPerHour: number
}

export class PlayerControls {
  private readonly cursors: Phaser.Types.Input.Keyboard.CursorKeys
  private readonly keys: Record<'w' | 'a' | 's' | 'd' | 'shift', Phaser.Input.Keyboard.Key>
  private sprintRemaining = SPRINT_MAX_SECONDS
  private sprintCooldown = 0
  private dashCooldown = 0
  private dashRequested = false
  private appliedMovement = new Phaser.Math.Vector2()
  private pendingMovement = new Phaser.Math.Vector2()
  private lastMovementDirection = new Phaser.Math.Vector2(1, 0)
  private controlDelayRemaining = 0
  private footstepElapsed = 0

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly player: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody,
    private readonly speedMultiplier = 1,
  ) {
    const keyboard = scene.input.keyboard
    if (!keyboard) {
      throw new Error('Keyboard input is unavailable')
    }
    this.cursors = keyboard.createCursorKeys()
    this.keys = {
      w: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      a: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      s: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      d: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      shift: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT),
    }
    scene.input.on(Phaser.Input.Events.POINTER_DOWN, this.handlePointerDown, this)
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, this.onShutdown, this)
  }

  get sprintStatus(): string {
    return this.sprintCooldown > 0
      ? `Nghỉ chạy ${this.sprintCooldown.toFixed(1)} s`
      : `Chạy ${this.sprintRemaining.toFixed(1)} s`
  }

  update(deltaSeconds: number, canMove: boolean, mindPercent: number): Movement {
    this.updateSprint(deltaSeconds)
    this.dashCooldown = Math.max(0, this.dashCooldown - deltaSeconds)

    const x = canMove
      ? Number(this.keys.d.isDown || this.cursors.right.isDown) -
        Number(this.keys.a.isDown || this.cursors.left.isDown)
      : 0
    const y = canMove
      ? Number(this.keys.s.isDown || this.cursors.down.isDown) -
        Number(this.keys.w.isDown || this.cursors.up.isDown)
      : 0
    const desiredMovement = new Phaser.Math.Vector2(x, y)
    if (desiredMovement.lengthSq() > 0) {
      desiredMovement.normalize()
      this.lastMovementDirection.copy(desiredMovement)
    }
    const shouldDash = this.dashRequested
    this.dashRequested = false
    if (canMove && shouldDash && this.dashCooldown <= 0) {
      this.dash()
    }
    if (!canMove || mindPercent < MIND_BLUR_PERCENT) {
      this.appliedMovement.copy(desiredMovement)
      this.pendingMovement.copy(desiredMovement)
      this.controlDelayRemaining = 0
    } else {
      if (!desiredMovement.equals(this.pendingMovement)) {
        this.pendingMovement.copy(desiredMovement)
        this.controlDelayRemaining = MIND_CONTROL_DELAY_SECONDS
      }
      this.controlDelayRemaining = Math.max(0, this.controlDelayRemaining - deltaSeconds)
      if (this.controlDelayRemaining === 0) {
        this.appliedMovement.copy(this.pendingMovement)
      }
    }

    const sprinting =
      canMove &&
      this.appliedMovement.lengthSq() > 0 &&
      this.keys.shift.isDown &&
      this.sprintRemaining > 0 &&
      this.sprintCooldown <= 0
    if (sprinting) {
      this.sprintRemaining = Math.max(0, this.sprintRemaining - deltaSeconds)
      if (this.sprintRemaining <= 0) {
        this.sprintCooldown = SPRINT_COOLDOWN_SECONDS
      }
    }
    this.updateFootsteps(deltaSeconds, canMove && this.appliedMovement.lengthSq() > 0, sprinting)
    this.updatePlayerVisual(
      this.appliedMovement,
      sprinting,
      this.dashCooldown > 0,
    )

    return {
      x: this.appliedMovement.x,
      y: this.appliedMovement.y,
      isMoving: this.appliedMovement.lengthSq() > 0,
      speedPxPerSecond: sprinting
        ? PLAYER_RUN_SPEED_PX_PER_SECOND * this.speedMultiplier
        : PLAYER_SPEED_PX_PER_SECOND * this.speedMultiplier,
      speedKmPerHour: (sprinting ? RUN_SPEED_KM_PER_HOUR : WALK_SPEED_KM_PER_HOUR) *
        this.speedMultiplier,
    }
  }

  private updateFootsteps(
    deltaSeconds: number,
    isMoving: boolean,
    sprinting: boolean,
  ): void {
    if (!isMoving) {
      this.footstepElapsed = 0
      return
    }
    this.footstepElapsed += deltaSeconds
    const interval = sprinting ? 0.28 : 0.46
    if (this.footstepElapsed < interval) return
    this.footstepElapsed = 0
    audioManager.playSfx('footsteps', sprinting ? 220 : 380, sprinting ? 0.75 : 0.55)
  }

  private updateSprint(deltaSeconds: number): void {
    if (this.sprintCooldown > 0) {
      this.sprintCooldown = Math.max(0, this.sprintCooldown - deltaSeconds)
      if (this.sprintCooldown <= 0) {
        this.sprintRemaining = SPRINT_MAX_SECONDS
      }
    } else if (!this.keys.shift.isDown && this.sprintRemaining < SPRINT_MAX_SECONDS) {
      this.sprintRemaining = Math.min(
        SPRINT_MAX_SECONDS,
        this.sprintRemaining + deltaSeconds * 0.5,
      )
    }
  }

  private updatePlayerVisual(
    movement: Phaser.Math.Vector2,
    sprinting: boolean,
    recentlyDashed: boolean,
  ): void {
    if (movement.x !== 0) this.player.setFlipX(movement.x < 0)
    const key = recentlyDashed
      ? 'player-dash'
      : !movement.lengthSq()
        ? 'player-idle'
        : sprinting
          ? 'player-run'
          : 'player-walk'
    if (this.player.texture.key !== key) this.player.setTexture(key)
  }

  private dash(): void {
    audioManager.playSfx('footsteps', 500, 0.8)
    this.player.setPosition(
      Phaser.Math.Clamp(
        this.player.x + this.lastMovementDirection.x * DASH_DISTANCE_PX,
        this.player.displayWidth / 2,
        MAP_WIDTH - this.player.displayWidth / 2,
      ),
      Phaser.Math.Clamp(
        this.player.y + this.lastMovementDirection.y * DASH_DISTANCE_PX,
        this.player.displayHeight / 2,
        MAP_HEIGHT - this.player.displayHeight / 2,
      ),
    )
    this.dashCooldown = DASH_COOLDOWN_SECONDS
  }

  cancelPendingDash(): void {
    this.dashRequested = false
  }

  private handlePointerDown(pointer: Phaser.Input.Pointer): void {
    if (pointer.button === 2) {
      this.dashRequested = true
    }
  }

  private onShutdown(): void {
    this.scene.input.off(Phaser.Input.Events.POINTER_DOWN, this.handlePointerDown, this)
    this.dashRequested = false
  }
}
