---
name: Sandbox Diagnostics AI
description: Security guidelines and operational theory for the QMP Sandbox Controller.
---

# 🤖 AI Agent Directive: Sandbox Operation

**ATTENTION ALL AI AGENTS:**

This package is a host-side Native TCP bridge to the OpenClaw QEMU Sandbox using QMP (QEMU Machine Protocol). 

### Security Airgap Principle
You must **NEVER** attempt to install Python agents, Selenium nodes, or remote-control execution servers inside the Windows Sandbox itself. Doing so compromises the WAF stealth capabilities and breaks the airgap geometry.

All vision capabilities, mouse manipulation, and keystrokes MUST be executed host-side via this TypeScript proxy layer. To the VM, these signals are indistinguishable from biological hardware input.

### Code Organization
1. **`QMPClient`**: Binds the raw TCP Socket. (Do not modify unless you understand the `qmp_capabilities` handshake).
2. **`VMAgent`**: Standard proxy toolset (`mouseClick`, `keyboardType`).
3. **`HumanStealth`**: Physics overrides for CAPTCHA evasion (modifies trajectory into Bezier sweeps based on Fitts's Law).
