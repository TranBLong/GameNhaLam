import Phaser from 'phaser'
import './style.css'
import { BootScene } from './BootScene'
import { Chapter1Scene } from './Chapter1Scene'
import { Chapter2Scene } from './Chapter2Scene'
import { Chapter3Scene } from './Chapter3Scene'
import { Chapter4Scene } from './Chapter4Scene'
import { Chapter5Scene } from './Chapter5Scene'
import { MainMenuScene } from './MainMenuScene'
import { ChapterSelectScene } from './ChapterSelectScene'
import { GAME_HEIGHT, GAME_WIDTH } from './config'

const app = document.querySelector<HTMLDivElement>('#app')
if (!app) {
  throw new Error('Missing #app mount element')
}

app.innerHTML = '<div id="game"></div>'

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: '#101510',
  pixelArt: true,
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 0 },
      debug: false,
    },
  },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [
    BootScene,
    MainMenuScene,
    ChapterSelectScene,
    Chapter1Scene,
    Chapter2Scene,
    Chapter3Scene,
    Chapter4Scene,
    Chapter5Scene,
  ],
})

const returnToMenu = (event: KeyboardEvent): void => {
  if (event.code !== 'Escape') return
  const activeScene = game.scene.getScenes<Phaser.Scene[]>(true)[0]
  if (!activeScene || activeScene.scene.key === 'MainMenu') return
  event.preventDefault()
  activeScene.scene.start('MainMenu')
}

window.addEventListener('keydown', returnToMenu)
game.events.once(Phaser.Core.Events.DESTROY, () => {
  window.removeEventListener('keydown', returnToMenu)
})
