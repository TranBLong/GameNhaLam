import type Phaser from 'phaser'
import type { ChapterRunState } from '../ChapterRunState'
import type { Chapter3Checkpoint } from './Chapter3CheckpointStore'
import { Chapter3CheckpointStore } from './Chapter3CheckpointStore'
import { ChapterEntryStore } from '../ChapterEntryStore'
import { ProgressStore } from '../ProgressStore'
import type { Chapter3Systems } from './Chapter3Systems'
import type { Chapter3Environment } from './Chapter3Environment'
import {
  CHAPTER3_INITIAL_DISTANCE_KM,
} from '../config'

export class Chapter3Progress {
  private readonly store = new Chapter3CheckpointStore()
  remainingDistanceKm = CHAPTER3_INITIAL_DISTANCE_KM
  beforeBossCheckpointSaved = false
  openingShown = false
  houseVisited = false
  vehicleBroken = false
  bossDefeated = false
  chapterComplete = false

  restore(checkpoint?: Chapter3Checkpoint): void {
    this.remainingDistanceKm = checkpoint?.remainingDistanceKm ?? CHAPTER3_INITIAL_DISTANCE_KM
    this.beforeBossCheckpointSaved =
      ['before-boss', 'boss-defeated'].includes(checkpoint?.checkpoint ?? '') ||
      checkpoint?.vehicleBroken === true
    this.openingShown = checkpoint?.openingShown ?? false
    this.houseVisited = checkpoint?.houseVisited ?? false
    this.vehicleBroken = checkpoint?.vehicleBroken ?? false
    this.bossDefeated = checkpoint?.bossDefeated ?? false
    this.chapterComplete = checkpoint?.checkpoint === 'chapter-complete'
  }

  save(
    checkpoint: Chapter3Checkpoint['checkpoint'],
    player: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody,
    systems: Chapter3Systems,
    environment: Chapter3Environment,
  ): void {
    if (checkpoint === 'chapter-start') new ChapterEntryStore().saveIfMissing(3, this.runState(systems))
    if (checkpoint === 'chapter-complete') {
      const progression = new ProgressStore()
      progression.complete(3)
      progression.saveChapterEntry(4, this.runState(systems))
    }
    this.store.save({
      checkpoint,
      x: player.x,
      y: player.y,
      remainingDistanceKm: this.remainingDistanceKm,
      state: this.runState(systems),
      worldItems: systems.inventory.remainingWorldItems,
      openedSupplyBoxes: environment.openedSupplyBoxes,
      openingShown: this.openingShown,
      houseVisited: environment.isHomeVisited,
      vehicleBroken: this.vehicleBroken,
      bossDefeated: this.bossDefeated,
    })
  }

  runState(systems: Chapter3Systems): ChapterRunState {
    return {
      phone: systems.phone.state,
      gun: systems.gun.state,
      inventory: systems.inventory.carriedItems,
      vehicle: systems.vehicle.state,
    }
  }
}
