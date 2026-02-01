#!/usr/bin/env node

const fs = require("fs")
const path = require("path")
const { execSync } = require("child_process")

const colors = {
  reset: "\x1b[0m",
  green: "\x1b[32m",
  red: "\x1b[31m",
  yellow: "\x1b[33m",
  blue: "\x1b[36m",
}

function log(message, color = "reset") {
  console.log(`${colors[color]}${message}${colors.reset}`)
}

function checkFile(filePath, description) {
  const fullPath = path.join(process.cwd(), filePath)
  if (fs.existsSync(fullPath)) {
    log(`✓ ${description}`, "green")
    return true
  } else {
    log(`✗ ${description} - Missing: ${filePath}`, "red")
    return false
  }
}

function checkCommand(command, description) {
  try {
    execSync(`${command} --version`, { stdio: "ignore" })
    log(`✓ ${description}`, "green")
    return true
  } catch {
    log(`✗ ${description} - Not installed`, "red")
    return false
  }
}

log("\n╔════════════════════════════════════════╗", "blue")
log("║  LockTalk Desktop App Setup Checker    ║", "blue")
log("╚════════════════════════════════════════╝\n", "blue")

let allChecks = true

log("Checking Node.js & NPM:", "yellow")
allChecks &= checkCommand("node", "  Node.js")
allChecks &= checkCommand("npm", "  NPM")

log("\nChecking Core Files:", "yellow")
allChecks &= checkFile("public/electron.js", "  Electron main process")
allChecks &= checkFile("public/preload.js", "  Preload script")
allChecks &= checkFile("lib/electron-bridge.ts", "  Electron bridge")
allChecks &= checkFile("components/electron/window-controls.tsx", "  Window controls")
allChecks &= checkFile(".env.local", "  Environment config")

log("\nChecking Documentation:", "yellow")
allChecks &= checkFile("QUICK_START.md", "  Quick start guide")
allChecks &= checkFile("DESKTOP_APP_GUIDE.md", "  Desktop app guide")
allChecks &= checkFile("ELECTRON_SETUP.md", "  Electron setup guide")

log("\nChecking Dependencies:", "yellow")
if (fs.existsSync("node_modules")) {
  log("  node_modules found", "green")

  if (fs.existsSync("node_modules/electron")) {
    log("  ✓ Electron installed", "green")
  } else {
    log("  ✗ Electron not installed - Run: npm install", "red")
    allChecks = false
  }

  if (fs.existsSync("node_modules/electron-builder")) {
    log("  ✓ Electron Builder installed", "green")
  } else {
    log("  ✗ Electron Builder not installed - Run: npm install", "red")
  }
} else {
  log("  ✗ node_modules not found - Run: npm install", "red")
  allChecks = false
}

log("\n" + "─".repeat(40), "blue")

if (allChecks) {
  log("✓ All checks passed! Setup is ready.", "green")
  log("\nNext steps:", "yellow")
  log("  1. npm run dev          (Start development)", "reset")
  log("  2. Read QUICK_START.md  (Learn how to use)", "reset")
} else {
  log("✗ Some checks failed. Please fix the issues above.", "red")
  log("\nRun this to fix most issues:", "yellow")
  log("  npm install", "reset")
}

log("", "reset")
