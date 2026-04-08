import "dotenv/config";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ListToolsRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import { VNCClient } from "./VNCClient.js";
import { VMAgent } from "./VMAgent.js";
import { HumanStealth } from "./HumanStealth.js";
import { Buffer } from "buffer";

// Ensure Node natively captures unhandled prompts to prevent crashing the stdio transport
process.on('uncaughtException', (err) => {
   console.error("MCP Uncaught Exception:", err);
});

(async () => {
   const args = process.argv.slice(2);
   let host = process.env.VNC_HOST || '127.0.0.1';
   let port = process.env.VNC_PORT ? parseInt(process.env.VNC_PORT, 10) : 5900;
   let password = process.env.VNC_PASSWORD || undefined;

   // Parse CLI boundaries dynamically (--host=X --port=Y --password=Z)
   for (const arg of args) {
       if (arg.startsWith('--host=')) host = arg.split('=')[1];
       if (arg.startsWith('--port=')) port = parseInt(arg.split('=')[1], 10);
       if (arg.startsWith('--password=')) password = arg.split('=')[1];
   }

   const client = new VNCClient();
   const agent = new VMAgent(client);
   const stealth = new HumanStealth(agent);

   console.error(`[MCP] Booting... Attempting VNC handshake on ${host}:${port}`);
   
   try {
       await client.connect(host, port, password);
       console.error(`[MCP] VNC Connection Established Natively!`);
   } catch (err: any) {
       console.error(`[MCP] Fatal VNC Handshake Failure: ${err.message}`);
       process.exit(1);
   }

   const server = new Server({
       name: "Stealth-VNC-MCP",
       version: "1.0.0"
   }, {
       capabilities: { tools: {} }
   });

   // Simple Asynchronous Mutex Queue safely protecting the Human Bezier array from parallel teleportation
   let isExecuting = false;
   const actionQueue: (() => Promise<void>)[] = [];

   async function processQueue() {
       if (isExecuting) return;
       isExecuting = true;

       while (actionQueue.length > 0) {
           const action = actionQueue.shift();
           if (action) {
               try {
                   await action();
               } catch (e: any) {
                   console.error(`[MCP Queue Error]: ${e.message}`);
               }
           }
       }

       isExecuting = false;
   }

   function enqueue<T>(task: () => Promise<T>): Promise<T> {
       return new Promise((resolve, reject) => {
           actionQueue.push(async () => {
               try {
                   resolve(await task());
               } catch (e) {
                   reject(e);
               }
           });
           processQueue();
       });
   }

   server.setRequestHandler(ListToolsRequestSchema, async () => ({
       tools: [
           {
               name: "vm_get_screen",
               description: "Captures a raw, uncompressed graphical screenshot of the active VNC payload. Use this absolutely first to visually query the target VM state.",
               inputSchema: { type: "object", properties: {} }
           },
           {
               name: "vm_stealth_move_to",
               description: "Biologically moves the mouse pointer absolutely dynamically across the VNC screen mathematically abiding by native Fitts's Law human trajectories.",
               inputSchema: {
                   type: "object",
                   properties: {
                       targetX: { type: "number", description: "Absolute X Coordinate" },
                       targetY: { type: "number", description: "Absolute Y Coordinate" },
                       targetWidth: { type: "number", description: "Physical size of the UI button to calculate biological accuracy variance." }
                   },
                   required: ["targetX", "targetY"]
               }
           },
           {
               name: "vm_stealth_click",
               description: "Clicks the logical hardware button simulating mechanical switch weight and recoil deviation natively.",
               inputSchema: {
                   type: "object",
                   properties: {
                       button: { type: "string", enum: ["Left", "Right", "Middle"], description: "Physical switch mask." },
                       fluctuation: { type: "number", description: "Max variance displacement (px). Shrink for tiny checkboxes." }
                   }
               }
           },
           {
               name: "vm_organic_typing",
               description: "Dispatches keyboard payloads character-by-character natively mapping human delay distributions organically.",
               inputSchema: {
                   type: "object",
                   properties: {
                       text: { type: "string", description: "Text corpus to transmit via KeySym." },
                       wpm: { type: "number", description: "Average Words Per Minute structural speed." }
                   },
                   required: ["text"]
               }
           },
           {
               name: "vm_stealth_scroll",
               description: "Fires mechanical wheel structures natively mapping anatomical finger lifting intervals.",
               inputSchema: {
                   type: "object",
                   properties: {
                       ticks: { type: "number", description: "Number of structural wheel clicks." },
                       direction: { type: "string", enum: ["up", "down"] }
                   },
                   required: ["ticks"]
               }
           }
       ]
   }));

   server.setRequestHandler(CallToolRequestSchema, async (request) => {
       const args = request.params.arguments || {};
       
       if (request.params.name === "vm_get_screen") {
           // Screen capture is mathematically isolated from the mouse bezier Mutex Queue to allow simultaneous streaming
           try {
               const frame = await agent.takeScreenshot();
               return {
                   content: [
                       {
                           type: "image",
                           data: frame.toString("base64"),
                           mimeType: "image/png"
                       }
                   ]
               };
           } catch (e: any) {
               return { content: [{ type: "text", text: `Screenshot Execution Fault: ${e.message}` }] };
           }
       }

       // Hardware mechanical overrides are dynamically safely locked behind the Event Queue structure
       return await enqueue(async () => {
           try {
               switch (request.params.name) {
                   case "vm_stealth_move_to": {
                       await stealth.stealthMoveTo(Number(args.targetX), Number(args.targetY), args.targetWidth ? Number(args.targetWidth) : 40);
                       return { content: [{ type: "text", text: "Successfully completed human Fitts's Law trajectory mapping." }] };
                   }
                   case "vm_stealth_click": {
                       await stealth.stealthClick(args.button as string || 'Left', args.fluctuation ? Number(args.fluctuation) : 2);
                       return { content: [{ type: "text", text: "Hardware switch depressed successfully." }] };
                   }
                   case "vm_organic_typing": {
                       await stealth.organicTyping(args.text as string, args.wpm ? Number(args.wpm) : 110);
                       return { content: [{ type: "text", text: "Corpus sequentially emitted organically." }] };
                   }
                   case "vm_stealth_scroll": {
                       await stealth.stealthScrollMouse(Number(args.ticks), args.direction as "up" | "down" || "down");
                       return { content: [{ type: "text", text: "Mechanical wheel swept safely." }] };
                   }
                   default:
                       return { content: [{ type: "text", text: "Unknown Tool Pipeline." }] };
               }
           } catch (e: any) {
               return { content: [{ type: "text", text: `Physical Hook Fault: ${e.message}` }] };
           }
       });
   });

   const transport = new StdioServerTransport();
   await server.connect(transport);
   console.error("[MCP] Transport Bridge fully engaged on Stdio streams structurally!");
})();
