// Dimensions of the largest whole-pixel crop with this exact shape.
// Rotation comes after cropping, so swap the axes for quarter-turn exports.
export function printFrame(width, height, shape, portrait = false, quarterTurn = false) {
  const [long, short] = shape.split(':').map(Number);
  const [across, down] = portrait !== quarterTurn ? [short, long] : [long, short];
  const units = Math.floor(Math.min(width / across, height / down));
  if (!(units >= 1)) return null;
  const w = units * across, h = units * down;
  return {x:Math.floor((width - w) / 2), y:Math.floor((height - h) / 2), width:w, height:h};
}
