import Phaser from 'phaser'

export function fadeInScene(scene: Phaser.Scene, duration = 500): void {
  scene.cameras.main.fadeIn(duration, 8, 12, 12)
}

export function fadeOutToScene(
  scene: Phaser.Scene,
  key: string,
  data?: unknown,
  duration = 600,
): void {
  if (scene.cameras.main.fadeEffect.isRunning) return
  scene.cameras.main.fadeOut(duration, 8, 12, 12)
  scene.cameras.main.once(
    Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE,
    () => scene.scene.start(key, data),
  )
}
