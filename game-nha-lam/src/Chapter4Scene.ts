import Phaser from 'phaser'
import { isChapterRunState } from './ChapterRunState'
import type { ChapterRunState } from './ChapterRunState'
import { Chapter4CheckpointStore, isChapter4Checkpoint } from './chapter4/Chapter4CheckpointStore'
import type { Chapter4Checkpoint } from './chapter4/Chapter4CheckpointStore'
import { Chapter4Session } from './chapter4/Chapter4Session'
import { defaultChapter4State } from './chapter4/Chapter4RunState'
import {
  CHAPTER4_DESTINATION_DISTANCE_KM,
  CHAPTER4_INITIAL_DISTANCE_KM,
  CHAPTER4_SUPPLY_BOXES,
  CHAPTER4_WALK_SEGMENT_LENGTHS_KM,
  MAP_HEIGHT,
  MAP_WIDTH,
  ROAD_Y,
} from './config'
import { ChapterEntryStore } from './ChapterEntryStore'
import { ProgressStore } from './ProgressStore'
import { addAtmosphere } from './Atmosphere'
import { fadeInScene } from './SceneTransitions'
import { audioManager } from './AudioManager'

export class Chapter4Scene extends Phaser.Scene {
  private incomingCheckpoint?: Chapter4Checkpoint
  private incomingState?: ChapterRunState
  private player!: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody
  private session?: Chapter4Session

  constructor() {
    super('Chapter4')
  }

  init(data: unknown): void {
    this.incomingCheckpoint = isChapter4Checkpoint(data) ? data : undefined
    this.incomingState = isChapterRunState(data) ? data : undefined
  }

  create(): void {
    fadeInScene(this)
    audioManager.startAmbience(4)
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      audioManager.stopAmbience()
      audioManager.stopSceneAudio()
    })
    const checkpoint = this.getCheckpoint()
    if (checkpoint.phase === 'complete' && checkpoint.route) {
      new ProgressStore().complete(4)
      this.scene.start('Chapter5', {
        route: checkpoint.route,
        skippedHugeBoss: checkpoint.route === 'walk',
        hugeBossDefeated: checkpoint.bossDefeated,
        remainingDistanceKm: CHAPTER4_DESTINATION_DISTANCE_KM,
        state: checkpoint.state,
      })
      return
    }
    this.physics.world.setBounds(0, 0, MAP_WIDTH, MAP_HEIGHT)
    this.cameras.main.setBounds(0, 0, MAP_WIDTH, MAP_HEIGHT)
    addAtmosphere(this, 4)
    this.player = this.physics.add.sprite(
      checkpoint.x, checkpoint.y, 'player',
    ).setCollideWorldBounds(true).setDepth(4)
    this.cameras.main.startFollow(this.player, true, 0.12, 0.12)
    this.session = new Chapter4Session(
      this,
      checkpoint,
      checkpoint.state,
      this.player,
      (route, state, hugeBossDefeated) => {
        this.scene.start('Chapter5', {
          route,
          skippedHugeBoss: route === 'walk',
          hugeBossDefeated,
          remainingDistanceKm: CHAPTER4_DESTINATION_DISTANCE_KM,
          state,
        })
      },
    )
  }

  update(_time: number, delta: number): void {
    this.session?.update(delta)
  }

  private getCheckpoint(): Chapter4Checkpoint {
    const saved = this.incomingCheckpoint ?? new Chapter4CheckpointStore().load()
    if (saved) return saved
    const entry = new ChapterEntryStore().load(4)
    const state = this.incomingState ?? entry ?? defaultChapter4State()
    return {
      phase: 'choice',
      segment: 0,
      remainingDistanceKm: CHAPTER4_INITIAL_DISTANCE_KM,
      trainKills: 0,
      trainEncounterStarted: false,
      bossDefeated: false,
      openedSupplyBoxes: Array(CHAPTER4_SUPPLY_BOXES).fill(false),
      x: 160,
      y: ROAD_Y,
      state,
      worldItems: [],
      futureWorldItems: Array.from({ length: CHAPTER4_WALK_SEGMENT_LENGTHS_KM.length }, () => []),
    }
  }
}
