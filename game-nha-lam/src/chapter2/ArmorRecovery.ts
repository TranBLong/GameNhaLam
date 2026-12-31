import {
  ARMOR_BOSS_ARMOR,
  ARMOR_BOSS_REGEN_PER_SECOND,
  ARMOR_BOSS_REGEN_WAIT_SECONDS,
} from '../config'

type ArmorState = 'armored' | 'broken-wait' | 'recovering'

export class ArmorRecovery {
  value = ARMOR_BOSS_ARMOR
  private state: ArmorState = 'armored'
  private waitRemaining = 0

  get stateLabel(): string {
    if (this.state === 'armored') return 'đang bảo vệ'
    if (this.state === 'recovering') return 'đang hồi'
    return `chờ hồi ${this.waitRemaining.toFixed(1)}s`
  }

  takeDamage(damage: number): boolean {
    if (this.state !== 'armored') {
      this.state = 'broken-wait'
      this.waitRemaining = ARMOR_BOSS_REGEN_WAIT_SECONDS
      return false
    }
    this.value = Math.max(0, this.value - damage)
    if (this.value === 0) this.restartWait()
    return true
  }

  update(deltaSeconds: number): boolean {
    if (this.state === 'armored' || deltaSeconds <= 0) return false
    let regenSeconds = deltaSeconds
    if (this.state === 'broken-wait') {
      if (regenSeconds < this.waitRemaining) {
        this.waitRemaining -= regenSeconds
        return false
      }
      regenSeconds -= this.waitRemaining
      this.state = 'recovering'
      this.waitRemaining = 0
    }
    const previous = this.value
    this.value = Math.min(
      ARMOR_BOSS_ARMOR,
      this.value + ARMOR_BOSS_REGEN_PER_SECOND * regenSeconds,
    )
    if (this.value >= ARMOR_BOSS_ARMOR) this.state = 'armored'
    return this.value !== previous
  }

  private restartWait(): void {
    this.state = 'broken-wait'
    this.waitRemaining = ARMOR_BOSS_REGEN_WAIT_SECONDS
  }
}
