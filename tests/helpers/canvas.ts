/** Canvas surface used by presentation tests. Callers can override methods to record drawing. */
export function canvasMock(overrides: Partial<CanvasRenderingContext2D> = {}): CanvasRenderingContext2D {
  const gradient = () => ({ addColorStop() {} });
  return {
    globalAlpha: 1, globalCompositeOperation: "source-over",
    fillStyle: "#000000", strokeStyle: "#000000", lineWidth: 1,
    shadowBlur: 0, shadowColor: "transparent", shadowOffsetX: 0, shadowOffsetY: 0,
    font: "16px sans-serif", textAlign: "left", textBaseline: "alphabetic",
    save() {}, restore() {}, translate() {}, rotate() {}, scale() {},
    setTransform() {}, resetTransform() {}, transform() {},
    fillRect() {}, strokeRect() {}, clearRect() {}, drawImage() {},
    beginPath() {}, closePath() {}, moveTo() {}, lineTo() {},
    rect() {}, roundRect() {}, arc() {}, ellipse() {},
    quadraticCurveTo() {}, bezierCurveTo() {}, clip() {}, fill() {}, stroke() {},
    fillText() {}, strokeText() {}, setLineDash() {}, getLineDash: () => [],
    measureText: (label: string) => ({ width: label.length * 16 }),
    createLinearGradient: gradient, createRadialGradient: gradient,
    ...overrides,
  } as unknown as CanvasRenderingContext2D;
}
