export class GridScene {
  resize(width, height) {
    this.width = width;
    this.height = height;
  }

  render(context, width, height) {
    context.clearRect(0, 0, width, height);
    context.fillStyle = "#071019";
    context.fillRect(0, 0, width, height);

    context.lineWidth = 1;
    context.strokeStyle = "rgba(94, 234, 212, 0.10)";
    context.beginPath();

    const gridSize = 48;
    for (let x = gridSize; x < width; x += gridSize) {
      context.moveTo(x + 0.5, 0);
      context.lineTo(x + 0.5, height);
    }
    for (let y = gridSize; y < height; y += gridSize) {
      context.moveTo(0, y + 0.5);
      context.lineTo(width, y + 0.5);
    }
    context.stroke();

    context.strokeStyle = "rgba(94, 234, 212, 0.32)";
    context.beginPath();
    context.moveTo(width / 2, 0);
    context.lineTo(width / 2, height);
    context.moveTo(0, height / 2);
    context.lineTo(width, height / 2);
    context.stroke();
  }
}
