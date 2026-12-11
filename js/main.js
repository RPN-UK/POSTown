// ---------- Boot ----------
(async function boot() {
  try { await Promise.all([document.fonts.load('9px "Pixelify Sans"'), document.fonts.load('bold 9px "Pixelify Sans"')]); } catch (e) { }
  const game = new Phaser.Game({
    type: Phaser.AUTO, parent: 'game', backgroundColor: '#1c1730', pixelArt: true, roundPixels: true, antialias: false,
    scale: { mode: Phaser.Scale.RESIZE, width: window.innerWidth, height: window.innerHeight },
    scene: [TownScene, OverlayScene], disableContextMenu: true, fps: { target: 60 }
  });
  window.GAME = game;
})();
