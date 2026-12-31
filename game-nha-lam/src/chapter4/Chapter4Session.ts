import Phaser from 'phaser'
import type { ChapterRunState } from '../ChapterRunState'
import { ChapterEntryStore } from '../ChapterEntryStore'
import { ProgressStore } from '../ProgressStore'
import {
  CHAPTER4_DESTINATION_DISTANCE_KM,
  CHAPTER4_SUPPLY_BOXES,
} from '../config'
import { Chapter4CheckpointStore } from './Chapter4CheckpointStore'
import type { Chapter4Checkpoint, Chapter4Route } from './Chapter4CheckpointStore'
import { Chapter4Environment } from './Chapter4Environment'
import { Chapter4Story } from './Chapter4Story'
import { createChapter4Systems } from './Chapter4Systems'
import type { Chapter4Systems } from './Chapter4Systems'
import { createCityItemGroups } from './Chapter4Items'
import { Chapter4WalkRoute } from './Chapter4WalkRoute'
import { Chapter4TrainRoute } from './Chapter4TrainRoute'
import { withoutChapter4Vehicle } from './Chapter4RunState'
export class Chapter4Session {
  readonly store = new Chapter4CheckpointStore()
  readonly environment: Chapter4Environment
  readonly story: Chapter4Story
  readonly systems: Chapter4Systems
  readonly checkpoint: Chapter4Checkpoint
  readonly keyE: Phaser.Input.Keyboard.Key
  readonly player: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody
  deltaSeconds = 0
  transitionLocked = false
  private walkRoute?: Chapter4WalkRoute
  private trainRoute?: Chapter4TrainRoute
  private itemSnapshot = ''

  constructor(
    readonly scene: Phaser.Scene,
    checkpoint: Chapter4Checkpoint,
    state: ChapterRunState,
    player: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody,
    private readonly onComplete: (
      route: Chapter4Route,
      state: ChapterRunState,
      hugeBossDefeated: boolean,
    ) => void,
  ) {
    this.checkpoint = checkpoint
    this.player = player
    this.environment = new Chapter4Environment(scene, player)
    this.story = new Chapter4Story(scene)
    const keyboard = scene.input.keyboard
    if (!keyboard) throw new Error('Keyboard input is unavailable')
    this.keyE = keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E)
    const runState = withoutChapter4Vehicle(state)
    checkpoint.state = runState
    this.systems = createChapter4Systems(
      scene, player, runState, checkpoint.worldItems,
      () => scene.scene.restart(this.store.load() ?? checkpoint),
    )
    this.setupPhase()
    this.itemSnapshot = this.inventorySnapshot()
    this.save()
    scene.events.on('monster-defeated', this.handleMonsterDefeated, this)
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, this.destroy, this)
  }

  chooseRoute(route: Chapter4Route): void {
    if (this.checkpoint.route || this.checkpoint.phase !== 'choice') return
    this.story.clearChoices()
    this.checkpoint.route = route
    if (route === 'walk') {
      const groups = createCityItemGroups(this.systems.inventory.carriedItems)
      this.checkpoint.futureWorldItems = groups
      this.checkpoint.worldItems = groups[0]
      this.checkpoint.futureWorldItems[0] = []
      this.checkpoint.openedSupplyBoxes = Array(CHAPTER4_SUPPLY_BOXES).fill(false)
      this.checkpoint.phase = 'city'
      this.walkRoute = new Chapter4WalkRoute(this)
    } else {
      this.checkpoint.phase = 'station'
      this.story.showDialogue('Cô: Mình nhớ ở đây có ga tàu. Lên xem thử vậy.')
      this.story.showNotice('Đi đến tàu và nhấn E để lên.')
      this.trainRoute = new Chapter4TrainRoute(this)
    }
    this.save()
  }

  update(delta: number): void {
    this.deltaSeconds = delta / 1000
    if (this.transitionLocked || this.checkpoint.phase === 'complete') return
    const { phone, flashlight, monsters, inventory, gun, controls } = this.systems
    phone.update(this.deltaSeconds)
    if (phone.isGameOver) return
    flashlight.update()
    monsters.update(this.deltaSeconds)
    const route = this.walkRoute ?? this.trainRoute
    const interactionConsumed = route?.beforeMovement() ?? false
    const canPickUp = this.checkpoint.phase !== 'choice' && this.checkpoint.phase !== 'station'
    if (monsters.isPlayerStunned) inventory.close()
    else if (!interactionConsumed) inventory.update(canPickUp)
    const canMove = this.checkpoint.route !== undefined &&
      !inventory.isOpen && !monsters.isPlayerStunned
    const movement = controls.update(this.deltaSeconds, canMove, phone.mindPercent)
    this.player.setVelocity(
      movement.x * movement.speedPxPerSecond,
      movement.y * movement.speedPxPerSecond,
    )
    if (this.walkRoute) {
      this.walkRoute.afterMovement(movement.isMoving, movement.speedKmPerHour, this.deltaSeconds)
    }
    this.trainRoute?.afterMovement()
    if (phone.isGameOver || this.transitionLocked) return
    gun.update(this.deltaSeconds)
    this.saveIfItemsChanged()
    phone.updateHud(
      this.checkpoint.remainingDistanceKm,
      controls.sprintStatus,
      `${inventory.status}\n${gun.status} | ${monsters.status}` +
        `${monsters.isPlayerStunned ? ' | Chuột phải bật lại nhạc' : ''}\n${this.routeStatus()}`,
    )
  }

  save(): void {
    this.checkpoint.x = this.player.x
    this.checkpoint.y = this.player.y
    this.checkpoint.state = this.runState()
    this.checkpoint.worldItems = this.systems.inventory.remainingWorldItems
    this.store.save(this.checkpoint)
  }

  complete(hugeBossDefeated: boolean): void {
    if (this.transitionLocked) return
    const route = this.checkpoint.route
    if (!route) throw new Error('Không thể hoàn thành Chương 4 khi chưa chọn nhánh.')
    this.transitionLocked = true
    this.checkpoint.phase = 'complete'
    this.checkpoint.bossDefeated = hugeBossDefeated
    this.checkpoint.remainingDistanceKm = CHAPTER4_DESTINATION_DISTANCE_KM
    this.player.setVelocity(0, 0)
    this.systems.monsters.clear()
    this.walkRoute?.destroy()
    this.trainRoute?.destroy()
    this.environment.destroy()
    this.save()
    const progress = new ProgressStore()
    progress.complete(4)
    new ChapterEntryStore().saveIfMissing(5, this.runState())
    this.onComplete(route, this.runState(), hugeBossDefeated)
  }

  private setupPhase(): void {
    this.story.showChapterTitle()
    if (!this.checkpoint.route || this.checkpoint.phase === 'choice') {
      this.checkpoint.route = undefined
      this.checkpoint.phase = 'choice'
      this.environment.drawCity(0)
      this.story.showRouteChoice((route) => this.chooseRoute(route))
      return
    }
    if (this.checkpoint.route === 'walk') this.walkRoute = new Chapter4WalkRoute(this)
    else this.trainRoute = new Chapter4TrainRoute(this)
  }

  private runState(): ChapterRunState {
    return {
      phone: this.systems.phone.state,
      gun: this.systems.gun.state,
      inventory: this.systems.inventory.carriedItems,
      vehicle: { ...this.checkpoint.state.vehicle, isInCar: false, isBroken: true },
    }
  }

  private routeStatus(): string {
    return this.walkRoute?.hudStatus ?? this.trainRoute?.hudStatus ?? ''
  }

  private inventorySnapshot(): string {
    return JSON.stringify([
      this.systems.inventory.carriedItems,
      this.systems.inventory.remainingWorldItems,
      this.checkpoint.openedSupplyBoxes,
    ])
  }

  private saveIfItemsChanged(): void {
    const snapshot = this.inventorySnapshot()
    if (snapshot === this.itemSnapshot) return
    this.itemSnapshot = snapshot
    this.save()
  }

  private handleMonsterDefeated(): void {
    this.trainRoute?.onMonsterDefeated()
  }

  private destroy(): void {
    this.scene.events.off('monster-defeated', this.handleMonsterDefeated, this)
    this.walkRoute?.destroy()
    this.trainRoute?.destroy()
    this.environment.destroy()
  }
}
