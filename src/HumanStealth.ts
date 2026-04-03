import { VMAgent } from './VMAgent';

export class HumanStealth {
  private agent: VMAgent;

  constructor(agent: VMAgent) {
    this.agent = agent;
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  private gaussianRandom(mean = 0, stdev = 1): number {
    const u = 1 - Math.random();
    const v = Math.random();
    const z = Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
    return Math.max(0.01, z * stdev + mean); 
  }

  private bezierCurve(t: number, p0: number, p1: number, p2: number, p3: number): number {
    return (
      Math.pow(1 - t, 3) * p0 +
      3 * Math.pow(1 - t, 2) * t * p1 +
      3 * (1 - t) * Math.pow(t, 2) * p2 +
      Math.pow(t, 3) * p3
    );
  }

  public async stealthDrag(dx: number, dy: number, steps = 40, durationSecs = 1.0): Promise<void> {
    await this.agent.mouseToggle('Left', true);
    await this.sleep(this.gaussianRandom(100, 20));

    const cp1x = dx * (0.1 + Math.random() * 0.3);
    const cp1y = dy * (Math.random() - 0.5) + (Math.random() * 20 - 10);
    const cp2x = dx * (0.6 + Math.random() * 0.3);
    const cp2y = dy * (0.5 + Math.random()) + (Math.random() * 20 - 10);

    let lastX = 0;
    let lastY = 0;
    const baseIntervalMs = (durationSecs * 1000) / steps;

    for (let i = 1; i <= steps; i++) {
        const linearT = i / steps;
        const t = (Math.sin((linearT - 0.5) * Math.PI) + 1) / 2.0;

        const curX = this.bezierCurve(t, 0, cp1x, cp2x, dx);
        const curY = this.bezierCurve(t, 0, cp1y, cp2y, dy);

        const moveX = Math.round(curX - lastX);
        const moveY = Math.round(curY - lastY);

        if (moveX !== 0 || moveY !== 0) {
            await this.agent.mouseMove(moveX, moveY);
        }

        lastX += moveX;
        lastY += moveY;

        await this.sleep(baseIntervalMs * (0.8 + Math.random() * 0.4));
    }

    await this.sleep(this.gaussianRandom(100, 30));
    await this.agent.mouseToggle('Left', false);
  }

  public async organicTyping(text: string, wpm = 110): Promise<void> {
    const baseDelayMs = (60.0 / (wpm * 5.0)) * 1000;

    for (const char of text) {
      await this.agent.keyboardTypeChar(char);

      let delay = this.gaussianRandom(baseDelayMs, baseDelayMs * 0.2);

      if (/[A-Z!@#$%^&*()_+{}|:"<>?~]/.test(char)) delay *= (1.3 + Math.random() * 0.5);
      if (char === ' ') delay *= (1.1 + Math.random() * 0.3);

      await this.sleep(delay);
    }
  }
}
