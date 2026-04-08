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

  public async stealthMouseMoveAbsolute(targetX: number, targetY: number, targetWidth = 40): Promise<void> {
    const dx = Math.round(targetX - this.agent.cursorX);
    const dy = Math.round(targetY - this.agent.cursorY);
    await this.stealthMouseMove(dx, dy, targetWidth);
  }

  public async stealthMouseMove(dx: number, dy: number, targetWidth = 40): Promise<void> {
    const distance = Math.max(1, Math.sqrt(dx * dx + dy * dy));
    
    // Fitts's Law (Shannon Formulation) calculates deterministic biological duration prediction
    const fittsDurationSecs = 0.15 + 0.20 * Math.log2(1 + distance / targetWidth);
    const steps = Math.max(10, Math.min(120, Math.floor(fittsDurationSecs * 60))); // ~60Hz visual trajectory tracking array

    const cp1x = dx * (0.1 + Math.random() * 0.3);
    const cp1y = dy * (Math.random() - 0.5) + (Math.random() * 20 - 10);
    const cp2x = dx * (0.6 + Math.random() * 0.3);
    const cp2y = dy * (0.5 + Math.random()) + (Math.random() * 20 - 10);

    let lastX = 0;
    let lastY = 0;
    const baseIntervalMs = (fittsDurationSecs * 1000) / steps;

    for (let i = 1; i <= steps; i++) {
        const linearT = i / steps;
        
        // Biological EaseOutQuart - Massively accelerates early, exponentially slows down homing onto the target layout box 
        const t = 1 - Math.pow(1 - linearT, 4);

        const curX = this.bezierCurve(t, 0, cp1x, cp2x, dx);
        const curY = this.bezierCurve(t, 0, cp1y, cp2y, dy);

        const moveX = Math.round(curX - lastX);
        const moveY = Math.round(curY - lastY);

        if (moveX !== 0 || moveY !== 0) {
            await this.agent.mouseMove(moveX, moveY);
        }

        lastX += moveX;
        lastY += moveY;

        // Neural-Mechanical Sleep Delay Injection
        // As the index physically approaches the boundary box (t > 0.8), retinal saccades dynamically spike the tracking drag variance heavily
        let delayVariance = (0.8 + Math.random() * 0.4);
        if (linearT > 0.8) {
            delayVariance = this.gaussianRandom(1.5, 0.5); // Micro-hesitation spikes structurally organically mimicking visual validation
        }

        await this.sleep(baseIntervalMs * delayVariance);
    }
  }

  public async stealthMoveTo(targetX: number, targetY: number, targetWidth = 40): Promise<void> {
    const dx = Math.round(targetX - this.agent.cursorX);
    const dy = Math.round(targetY - this.agent.cursorY);
    await this.stealthMouseMove(dx, dy, targetWidth);
  }

  public async stealthDragAbsolute(targetX: number, targetY: number, targetWidth = 40): Promise<void> {
    const dx = Math.round(targetX - this.agent.cursorX);
    const dy = Math.round(targetY - this.agent.cursorY);
    await this.stealthDrag(dx, dy, targetWidth);
  }

  public async stealthDrag(dx: number, dy: number, targetWidth = 40): Promise<void> {
    await this.agent.mouseToggle('Left', true);
    await this.sleep(this.gaussianRandom(100, 20));
    
    await this.stealthMouseMove(dx, dy, targetWidth);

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

  public async stealthClick(button = 'Left', fluctuationLimit = 2): Promise<void> {
    // 1. Switch Depression Torque: Pushing the mechanical switch pushes the mouse shell slightly natively
    await this.agent.mouseToggle(button, true);

    // Central Limit Theorem (CLT) approximation for a true normal distribution strictly centered at 0 
    const getBiologicalJitter = (stdev: number) => Math.round((Math.random() + Math.random() + Math.random() - 1.5) * stdev * 2.0);

    const rawJitterX = getBiologicalJitter(1.5);
    const rawJitterY = getBiologicalJitter(1.5);

    // Apply the down-stroke physical shift clamped strictly to the bounding parameter 
    const jitterX = Math.max(-fluctuationLimit, Math.min(fluctuationLimit, rawJitterX));
    const jitterY = Math.max(-fluctuationLimit, Math.min(fluctuationLimit, rawJitterY));

    if (jitterX !== 0 || jitterY !== 0) {
      await this.agent.mouseMove(jitterX, jitterY);
    }

    // Normal biological finger switch hold duration 
    await this.sleep(this.gaussianRandom(65, 15));

    // 2. Switch Release Recoil: The spring releases and the finger relieves pressure natively
    await this.agent.mouseToggle(button, false);

    // Biological reflex gently guides the cursor back toward original matrix, but it is rarely perfect
    if (jitterX !== 0 || jitterY !== 0) {
      const rawRecoilX = -jitterX + getBiologicalJitter(1.0);
      const rawRecoilY = -jitterY + getBiologicalJitter(1.0);

      const finalX = Math.max(-fluctuationLimit, Math.min(fluctuationLimit, rawRecoilX));
      const finalY = Math.max(-fluctuationLimit, Math.min(fluctuationLimit, rawRecoilY));
      
      if (finalX !== 0 || finalY !== 0) await this.agent.mouseMove(finalX, finalY);
    }
  }

  public async stealthScrollMouse(ticks: number, direction: 'down' | 'up' = 'down'): Promise<void> {
    const qmpButton = direction === 'down' ? 'WheelDown' : 'WheelUp';
    let ticksRemaining = ticks;

    while (ticksRemaining > 0) {
      // Humans physically swipe a mechanical wheel in bursts. Standard index finger spans roughly 2 to 6 notches per swipe structure.
      const burstSize = Math.max(1, Math.min(ticksRemaining, Math.floor(this.gaussianRandom(4, 2))));
      
      for (let i = 0; i < burstSize; i++) {
        // QEMU inherently natively categorizes wheel indexes functionally as temporary structural button clicks
        await this.agent.mouseClick(qmpButton);

        // Within a single finger swipe, consecutive literal notches happen incredibly rapidly but yield slight mechanical deviance
        if (i < burstSize - 1) {
            await this.sleep(this.gaussianRandom(60, 20)); 
        }
      }

      ticksRemaining -= burstSize;

      // After a physical swipe burst, the anatomical index finger must lift entirely off the wheel, drag upwards, and natively reset. 
      if (ticksRemaining > 0) {
        // Advanced "Power User" reset delay. Biologically sweeping rapidly natively.
        await this.sleep(this.gaussianRandom(120, 30));
      }
    }
  }
}
