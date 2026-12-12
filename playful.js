(function () {
  const toggle = document.getElementById('fun-toggle');
  const toolbar = document.getElementById('play-tools');
  const canvas = document.getElementById('play-canvas');
  if (!toggle || !toolbar || !canvas) return;

  const context = canvas.getContext('2d');
  const movedItems = new Map();
  const erasedItems = new Map();
  let enabled = false;
  let activeTool = 'draw';
  let activeColor = '#55CDFC';
  let drawingPointer = null;
  let dragging = null;

  function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  function clearDrawing() {
    context.clearRect(0, 0, canvas.width, canvas.height);
  }

  function setTool(tool) {
    activeTool = tool;
    document.body.classList.toggle('draw-active', tool === 'draw' && enabled);
    document.body.classList.toggle('move-active', tool === 'move' && enabled);
    toolbar.querySelectorAll('[data-tool]').forEach(function (button) {
      button.setAttribute('aria-pressed', String(button.dataset.tool === tool));
    });
  }

  function setColor(color) {
    activeColor = color;
    toolbar.querySelectorAll('[data-color]').forEach(function (button) {
      button.setAttribute('aria-pressed', String(button.dataset.color === color));
    });
  }

  function findItem(target) {
    return target.closest('h1, h2, p, img, .subtitle, .social-links, .news-item, .card');
  }

  function restorePage() {
    movedItems.forEach(function (original, item) {
      item.style.translate = original.translate;
      item.style.position = original.position;
      item.style.zIndex = original.zIndex;
    });
    movedItems.clear();
    erasedItems.forEach(function (wasHidden, item) { item.hidden = wasHidden; });
    erasedItems.clear();
    clearDrawing();
  }

  function setEnabled(value) {
    enabled = value;
    toggle.setAttribute('aria-pressed', String(enabled));
    toggle.textContent = enabled ? 'back to reality' : 'wanna have some fun?';
    toolbar.hidden = !enabled;
    if (enabled) {
      setTool('draw');
      setColor(activeColor);
    } else {
      drawingPointer = null;
      dragging = null;
      document.body.classList.remove('draw-active', 'move-active');
      restorePage();
    }
  }

  function beginDrawing(event) {
    drawingPointer = event.pointerId;
    context.beginPath();
    context.moveTo(event.clientX, event.clientY);
    context.strokeStyle = activeColor;
    context.lineWidth = 7;
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.shadowColor = activeColor;
    context.shadowBlur = 8;
  }

  function beginMoving(event, item) {
    if (!movedItems.has(item)) {
      movedItems.set(item, {
        translate: item.style.translate,
        position: item.style.position,
        zIndex: item.style.zIndex,
        x: 0,
        y: 0
      });
    }
    const original = movedItems.get(item);
    dragging = {
      item,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      baseX: original.x,
      baseY: original.y
    };
    if (getComputedStyle(item).position === 'static') item.style.position = 'relative';
    item.style.zIndex = '3';
  }

  function handlePointerDown(event) {
    if (!enabled || event.target.closest('#play-controls')) return;
    if (event.target.closest('a, button, input, textarea, select')) return;

    if (activeTool === 'draw') {
      event.preventDefault();
      beginDrawing(event);
      return;
    }

    const item = findItem(event.target);
    if (!item) return;
    event.preventDefault();

    if (activeTool === 'move') {
      beginMoving(event, item);
    } else if (activeTool === 'erase') {
      if (!erasedItems.has(item)) erasedItems.set(item, item.hidden);
      item.hidden = true;
    }
  }

  function handlePointerMove(event) {
    if (drawingPointer === event.pointerId) {
      context.lineTo(event.clientX, event.clientY);
      context.stroke();
      return;
    }

    if (dragging && dragging.pointerId === event.pointerId) {
      const x = dragging.baseX + event.clientX - dragging.startX;
      const y = dragging.baseY + event.clientY - dragging.startY;
      const original = movedItems.get(dragging.item);
      original.x = x;
      original.y = y;
      dragging.item.style.translate = `${x}px ${y}px`;
    }
  }

  function handlePointerUp(event) {
    if (drawingPointer === event.pointerId) drawingPointer = null;
    if (dragging && dragging.pointerId === event.pointerId) dragging = null;
  }

  toggle.addEventListener('click', function () { setEnabled(!enabled); });

  toolbar.addEventListener('click', function (event) {
    const toolButton = event.target.closest('[data-tool]');
    const colorButton = event.target.closest('[data-color]');
    if (toolButton) setTool(toolButton.dataset.tool);
    if (colorButton) setColor(colorButton.dataset.color);
    if (event.target.closest('[data-action="clear"]')) clearDrawing();
  });

  window.addEventListener('pointerdown', handlePointerDown, true);
  window.addEventListener('pointermove', handlePointerMove, true);
  window.addEventListener('pointerup', handlePointerUp, true);
  window.addEventListener('pointercancel', handlePointerUp, true);
  window.addEventListener('resize', resizeCanvas);
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && enabled) setEnabled(false);
  });

  resizeCanvas();
}());
