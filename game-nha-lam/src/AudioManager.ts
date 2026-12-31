import gunUrl from '../../assets/GunSound.mp3'
import reloadUrl from '../../assets/GunReload.mp3'
import footstepsUrl from '../../assets/footsteps.wav'
import monsterWalkUrl from '../../assets/WalkSoundMonster.mp3'
import monsterAttackUrl from '../../assets/monster_attack.wav'
import heartUrl from '../../assets/heart.wav'
import tinnitusUrl from '../../assets/tinnitus.mp3'
import flashlightOnUrl from '../../assets/FlashlightOn.mp3'
import flashlightOffUrl from '../../assets/FlashlightOff.mp3'
import walkmanUrl from '../../assets/walkman_music.mp3'
import { ProceduralAmbience } from './ProceduralAmbience'

type Settings = {
  master: number
  music: number
  sfx: number
  muted: boolean
  musicEnabled: boolean
}

const STORAGE_KEY = 'game-nha-lam-audio'
const POOL_LIMIT = 12

export class AudioManager {
  private settings: Settings
  private readonly pools = new Map<string, HTMLAudioElement[]>()
  private readonly cooldown = new Map<string, number>()
  private readonly ambience = new ProceduralAmbience()
  private walkman?: HTMLAudioElement
  private walkmanPending = false
  private activeSfx = 0
  private urls: Record<string, string>
  private walkmanFadeTimer?: number

  constructor() {
    this.settings = this.load()
    this.urls = {
      gun: gunUrl,
      reload: reloadUrl,
      footsteps: footstepsUrl,
      monsterWalk: monsterWalkUrl,
      monsterAttack: monsterAttackUrl,
      hit: heartUrl,
      heart: heartUrl,
      tinnitus: tinnitusUrl,
      flashlightOn: flashlightOnUrl,
      flashlightOff: flashlightOffUrl,
      bossWarning: tinnitusUrl,
      bossDefeat: heartUrl,
      wave: monsterAttackUrl,
      vehicle: heartUrl,
      pickup: footstepsUrl,
    }
  }

  get state(): Settings {
    return { ...this.settings }
  }

  unlock(): void {
    if (this.walkmanPending) this.playWalkman()
  }

  setSettings(patch: Partial<Settings>): void {
    this.settings = { ...this.settings, ...patch }
    this.save()
    this.applyVolumes()
  }

  playSfx(key: string, cooldownMs = 80, volume = 1): void {
    if (this.settings.muted || this.activeSfx >= POOL_LIMIT) return
    const now = performance.now()
    if ((this.cooldown.get(key) ?? 0) > now) return
    this.cooldown.set(key, now + cooldownMs)
    const url = this.urls[key]
    if (!url) return
    const pool = this.pools.get(key) ?? []
    let audio = pool.find((item) => item.paused)
    if (!audio) {
      if (pool.length >= 3) return
      audio = new Audio(url)
      pool.push(audio)
      this.pools.set(key, pool)
    }
    audio.currentTime = 0
    audio.volume = this.settings.sfx * this.settings.master * volume
    audio.play().catch(() => undefined)
    this.activeSfx += 1
    audio.addEventListener('ended', () => { this.activeSfx = Math.max(0, this.activeSfx - 1) }, { once: true })
  }

  playWalkman(): void {
    this.walkmanPending = true
    if (!this.settings.musicEnabled || this.settings.muted) return
    if (!this.walkman) {
      this.walkman = new Audio(walkmanUrl)
      this.walkman.loop = true
    }
    this.applyVolumes()
    void this.walkman.play().then(() => { this.walkmanPending = false }).catch(() => undefined)
  }

  stopWalkman(): void {
    if (this.walkmanFadeTimer !== undefined) window.clearTimeout(this.walkmanFadeTimer)
    this.walkmanFadeTimer = undefined
    this.walkmanPending = false
    if (!this.walkman) return
    this.walkman.pause()
    this.walkman.currentTime = 0
  }

  pauseWalkman(): void {
    this.walkman?.pause()
  }

  fadeWalkman(targetVolume: number, duration = 500): void {
    if (!this.walkman) return
    if (this.walkmanFadeTimer !== undefined) window.clearTimeout(this.walkmanFadeTimer)
    const start = this.walkman.volume
    let step = 0
    const tick = () => {
      step += 1
      if (this.walkman) this.walkman.volume =
        start + (targetVolume - start) * step / 10
      if (step < 10) this.walkmanFadeTimer = window.setTimeout(tick, duration / 10)
      else this.walkmanFadeTimer = undefined
    }
    this.walkmanFadeTimer = window.setTimeout(tick, duration / 10)
  }

  startAmbience(chapter: number): void {
    this.ambience.start(
      chapter,
      this.settings.master,
      this.settings.musicEnabled && !this.settings.muted,
    )
  }

  stopAmbience(): void {
    this.ambience.stop()
  }

  stopSceneAudio(): void {
    this.pools.forEach((pool) => pool.forEach((audio) => {
      audio.pause()
      audio.currentTime = 0
    }))
    this.activeSfx = 0
  }

  private applyVolumes(): void {
    const walkmanVolume = this.settings.muted ? 0 : this.settings.music * this.settings.master
    if (this.walkman) this.walkman.volume = walkmanVolume
    this.ambience.setVolume(
      this.settings.master,
      this.settings.muted,
      this.settings.musicEnabled && !this.settings.muted,
    )
  }

  private load(): Settings {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Partial<Settings>
      return {
        master: typeof saved.master === 'number' ? saved.master : 0.8,
        music: typeof saved.music === 'number' ? saved.music : 0.7,
        sfx: typeof saved.sfx === 'number' ? saved.sfx : 0.9,
        muted: typeof saved.muted === 'boolean' ? saved.muted : false,
        musicEnabled: typeof saved.musicEnabled === 'boolean' ? saved.musicEnabled : true,
      }
    } catch {
      return { master: 0.8, music: 0.7, sfx: 0.9, muted: false, musicEnabled: true }
    }
  }

  private save(): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.settings))
  }
}

export const audioManager = new AudioManager()
