import { Buffer } from 'buffer';
import * as fs from 'fs';
import * as path from 'path';
import { QMPClient } from './QMPClient';
import { VMAgent } from './VMAgent';
import { HumanStealth } from './HumanStealth';
import { UTMManager } from './UTMManager';
import sharp from 'sharp';

// Make sure Ollama is accessible
const OLLAMA_URL = 'http://127.0.0.1:11434/api/generate';

async function askVision(buffer: Buffer, prompt: string): Promise<string> {
  const base64Image = buffer.toString('base64');

  const response = await fetch(OLLAMA_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'llama3.2-vision:latest',
      prompt: prompt,
      images: [base64Image],
      stream: false
    })
  });

  if (!response.ok) {
    throw new Error(`Ollama API error: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  return data.response.trim();
}

async function delay(ms: number) {
  return new Promise(r => setTimeout(r, ms));
}

(async () => {
  const vmName = 'Windows OpenClaw';
  const utm = new UTMManager();

  console.log(`[Agent] Provisioning QMP for ${vmName} on port 4444...`);
  try {
    utm.enableQMP(vmName, 4444);
  } catch (e: any) {
    console.error(`[Agent] Failed to rewrite plist: ${e.message}`);
  }

  const isRunning = await utm.isRunning(vmName);
  if (!isRunning) {
    console.log(`[Agent] Booting ${vmName} via UTM natively...`);
    await utm.startVM(vmName);
    console.log('[Agent] Giving UTM 20 seconds to establish visual display before TCP handshaking...');
    await delay(20000);
  } else {
    console.log(`[Agent] ${vmName} was already found booted natively.`);
  }

  const client = new QMPClient();
  const agent = new VMAgent(client);
  const stealth = new HumanStealth(agent);

  console.log('[Agent] Connecting to QMP Socket...');
  await client.connect();
  console.log('[Agent] QMP Ready.');

  let state = 'INIT';
  let retries = 0;

  while (state !== 'DONE') {
    if (retries > 10) {
      console.error('[Agent] Exceeded 10 iterative vision retries without structural progression. Safety Abort.');
      break;
    }

    console.log('[Agent] Reading framebuffer (Native In-Memory Named Pipe)...');
    
    // We execute the explicit zero-disk FIFO memory pipeline to entirely bypass SSD VFS hits
    const screenBuffer = await agent.takeScreenshot({ format: 'ppm', returnBuffer: true }) as Buffer;
    
    console.log(`[Agent] Securely piped ${(screenBuffer.length / 1024 / 1024).toFixed(2)} MB of raw video frame completely via RAM!`);

    console.log('[Agent] Compressing memory stream linearly to Lossless PNG via Sharp...');
    
    // Sharp's prebuilt libvips strips the netpbm codec. We organically shred the simple P6 format natively!
    const headerStr = screenBuffer.toString('ascii', 0, 100);
    const headerMatch = headerStr.match(/^P6\s+(\d+)\s+(\d+)\s+(\d+)\s/);
    if (!headerMatch) throw new Error('Unrecognized PPM header dynamically yielded from Named Pipe.');

    const width = parseInt(headerMatch[1], 10);
    const height = parseInt(headerMatch[2], 10);
    const rawPixels = screenBuffer.subarray(headerMatch[0].length);

    // Blast the naked memory slice natively through the Sharp tensor structure
    const compressedBuffer = await sharp(rawPixels, {
      raw: { width, height, channels: 3 }
    }).png().toBuffer();

    console.log('[Agent] Passing Framebuffer to Llama 3.2 Vision...');
    const visionPrompt = `
You are an autonomous AI system. Look at this screenshot and state categorize your observation.
Respond purely with ONE of the following precise keywords and NOTHING else:
- LOCK_SCREEN: If you see the Windows clock screen, lock screen, or login screen prompting for a password/PIN.
- DESKTOP: If you see the bare Windows desktop interface with the taskbar, but no browser is open claiming the full screen.
- EDGE_OPEN: If Microsoft Edge is currently open and visibly dominating the UI workspace.
- UNKNOWN: Only answer this if it is a black loading screen or something unexpected.
`;
    
    let classification = '';
    try {
      classification = await askVision(compressedBuffer, visionPrompt);
    } catch (e: any) {
      console.error('[Agent] Local Vision Node experienced a fault:', e.message);
      classification = 'UNKNOWN';
    }

    console.log(`\n[Agent] Raw Llama Vision Response:\n==================================================\n${classification}\n==================================================\n`);

    if (classification.includes('LOCK_SCREEN')) {
      console.log('[Agent] Sub-Routine: Unlocking Windows');
      await agent.keyboardTypeChar(' ');
      await delay(2000);
      await agent.typeText('1111');
      await delay(500);
      await agent.keyboardTypeChar('enter');
      await delay(8000); // Wait for windows to load profile data
      retries = 0;
    }
    else if (classification.includes('DESKTOP')) {
      console.log('[Agent] Sub-Routine: Launching Edge via Start Menu');
      await agent.keyboardTypeChar('meta');
      await delay(1500);
      await agent.typeText('Edge');
      await delay(1500); // Give start search time to populate
      await agent.keyboardTypeChar('enter');
      await delay(6000); // Give edge time to physically boot
      retries = 0;
    }
    else if (classification.includes('EDGE_OPEN')) {
      console.log('[Agent] Sub-Routine: Searching target metric');
      // Just start typing, worst case New Tab catches it.
      await agent.typeText('S&P 500 Price\n');
      console.log('[Agent] Search execution completed fully. Breaking autonomous loop.');
      state = 'DONE';
    }
    else {
      console.log('[Agent] Transient/Unknown State. Idling 4 seconds...');
      await delay(4000);
      retries++;
    }
  }

  client.disconnect();
  console.log('[Agent] Shutting down agent architecture.');
})();
