// Keyboard and mouse, translated into plain actions main.js applies.
// Mouse coordinates arrive in canvas pixels already scaled to the 1280x720
// table by main.js; hit-testing the hand lives in render.js beside the layout.
export function attachInput(canvas, actions) {
  const toTable = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  };

  canvas.addEventListener('pointermove', (event) => {
    const p = toTable(event);
    actions.hover(p.x, p.y);
  });
  canvas.addEventListener('pointerdown', (event) => {
    const p = toTable(event);
    actions.click(p.x, p.y);
  });

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (['arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
    if (key === 'arrowleft' || key === 'a') actions.move(-1);
    else if (key === 'arrowright' || key === 'd') actions.move(1);
    else if (key === 'enter' || key === ' ') actions.confirm();
    else if (key === 'e') actions.endTurn();
    else if (key === 'r') actions.restart();
    else if (key === 'm') actions.mute();
    else if (key === 'p' || key === 'escape') actions.pause();
    else if (/^[1-7]$/.test(key)) actions.pick(Number(key) - 1);
  });
}
