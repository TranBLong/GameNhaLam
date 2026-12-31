import Phaser from 'phaser'
import { Chapter4Boss } from './Chapter4Boss'
import { createTrainItems, createWreckItems } from './Chapter4Items'
import type { Chapter4Session } from './Chapter4Session'
import {
  CHAPTER4_TRAIN_MONSTER_GOAL,
  MAP_WIDTH,
  ROAD_Y,
} from '../config'

export class Chapter4TrainRoute {
  private boss?: Chapter4Boss
  private accidentStarted = false
  private status = ''

  constructor(private readonly run: Chapter4Session) {
    const { checkpoint, environment, player } = run
    if (checkpoint.phase === 'station') {
      environment.drawStation()
      player.setPosition(300, ROAD_Y)
    } else if (checkpoint.phase === 'train') {
      environment.drawStation()
      if (checkpoint.trainEncounterStarted) this.spawnRemainingMonsters()
    } else if (checkpoint.phase === 'wreck' || checkpoint.phase === 'boss') {
      environment.drawWreck()
      if (checkpoint.phase === 'wreck') this.showWreckDialogue()
      else this.startBoss()
    }
  }

  beforeMovement(): boolean {
    const { checkpoint, player, systems, story } = this.run
    if (checkpoint.phase === 'station' &&
      Phaser.Math.Distance.Between(player.x, player.y, 300, ROAD_Y) < 80 &&
      Phaser.Input.Keyboard.JustDown(this.run.keyE)) {
      checkpoint.phase = 'train'
      checkpoint.worldItems = createTrainItems(systems.inventory.carriedItems)
      systems.inventory.restoreWorldItems(checkpoint.worldItems)
      this.run.environment.drawStation()
      player.setPosition(MAP_WIDTH - 450, ROAD_Y)
      story.showDialogue('Cô: Có tàu thật. Không ngờ lại may mắn thế này.')
      story.showNotice('Đến đầu tàu kiểm tra')
      this.run.save()
      return true
    }
    return false
  }

  afterMovement(): void {
    const { checkpoint, player } = this.run
    if (checkpoint.phase === 'train') {
      if (!checkpoint.trainEncounterStarted && player.x <= MAP_WIDTH / 2) {
        this.run.save()
        checkpoint.trainEncounterStarted = true
        this.spawnRemainingMonsters()
        this.run.story.showNotice('Hãy tiêu diệt hết quái vật')
        this.run.scene.cameras.main.shake(500, 0.015)
        this.run.save()
      }
      if (checkpoint.trainEncounterStarted &&
        checkpoint.trainKills >= CHAPTER4_TRAIN_MONSTER_GOAL) this.accident()
    } else if (checkpoint.phase === 'wreck' && player.x >= MAP_WIDTH / 3) {
      this.startBoss()
    }
    this.boss?.update(this.run.deltaSeconds)
  }

  get hudStatus(): string {
    const { checkpoint } = this.run
    if (checkpoint.phase === 'train' && checkpoint.trainEncounterStarted) {
      return `Quái vật: ${checkpoint.trainKills}/${CHAPTER4_TRAIN_MONSTER_GOAL}`
    }
    if (checkpoint.phase === 'train') return 'Đến đầu tàu kiểm tra'
    if (checkpoint.phase === 'station') return 'E: lên tàu'
    return this.status
  }

  onMonsterDefeated(): void {
    const { checkpoint } = this.run
    if (checkpoint.phase !== 'train' || !checkpoint.trainEncounterStarted) return
    checkpoint.trainKills += 1
    this.run.save()
    if (checkpoint.trainKills >= CHAPTER4_TRAIN_MONSTER_GOAL) this.accident()
  }

  destroy(): void {
    this.boss?.destroy()
  }

  private spawnRemainingMonsters(): void {
    const remaining = CHAPTER4_TRAIN_MONSTER_GOAL - this.run.checkpoint.trainKills
    for (let index = 0; index < remaining; index += 1) {
      const x = 900 + (index * 137) % (MAP_WIDTH - 1800)
      const y = ROAD_Y + ((index % 3) - 1) * 100
      this.run.systems.monsters.addMonster(x, y, false, ROAD_Y - 200)
    }
  }

  private accident(): void {
    if (this.accidentStarted) return
    this.accidentStarted = true
    this.run.transitionLocked = true
    this.run.systems.monsters.clear()
    this.run.player.setVelocity(0, 0)
    this.run.scene.tweens.killAll()
    this.run.scene.cameras.main.shake(600, 0.02)
    this.run.scene.cameras.main.once(
      Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE,
      () => this.finishAccident(),
    )
    this.run.scene.cameras.main.fadeOut(600)
  }

  private finishAccident(): void {
    const { checkpoint, systems, player, environment, story } = this.run
    checkpoint.phase = 'wreck'
    checkpoint.worldItems = createWreckItems(systems.inventory.carriedItems)
    systems.inventory.restoreWorldItems(checkpoint.worldItems)
    player.setPosition(400, ROAD_Y)
    environment.drawWreck()
    story.showDialogue('Cô: Mình đang ở đâu thế này? ...Đi tiếp thôi, sắp tới nơi rồi.')
    this.status = 'Tàu gặp nạn'
    this.run.save()
    this.run.transitionLocked = false
    this.run.scene.cameras.main.fadeIn(600)
  }

  private showWreckDialogue(): void {
    this.run.story.showDialogue('Cô: Mình đang ở đâu thế này? ...Đi tiếp thôi, sắp tới nơi rồi.')
  }

  private startBoss(): void {
    if (this.boss || this.run.checkpoint.bossDefeated) return
    this.run.save()
    this.run.checkpoint.phase = 'boss'
    this.boss = new Chapter4Boss(
      this.run.scene,
      this.run.player,
      this.run.systems.phone,
      this.run.systems.monsters,
      () => {
        this.run.checkpoint.bossDefeated = true
        this.run.complete(true)
      },
    )
    this.run.save()
    this.status = 'Huge Boss xuất hiện'
  }
}
