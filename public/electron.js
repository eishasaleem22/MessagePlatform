// This fixes the ERR_REQUIRE_ESM error when running the Electron app

import { app, BrowserWindow, ipcMain, Menu, Tray } from "electron"
import path from "path"
import { fileURLToPath } from "url"

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const isDev = !app.isPackaged

let mainWindow
let tray = null
let isTrayAvailable = false // track if tray was successfully created

const createWindow = () => {
  let iconPath = null
  try {
    iconPath = path.join(__dirname, "icon.png")
  } catch (e) {
    console.log("[v0] Icon not found, continuing without icon")
  }

  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1000,
    minHeight: 700,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      nodeIntegration: false,
      contextIsolation: true,
      enableRemoteModule: false,
      sandbox: true,
    },
    ...(iconPath && { icon: iconPath }),
  })

  let startUrl
  if (isDev) {
    startUrl = "http://localhost:3000"
    console.log("[v0] Development mode - loading from:", startUrl)
  } else {
    const appPath = path.join(__dirname, "../.next/standalone")
    startUrl = `file://${appPath}`
    console.log("[v0] Production mode - loading from:", startUrl)
  }

  mainWindow.loadURL(startUrl)

  mainWindow.webContents.on("did-fail-load", (event, errorCode, errorDescription) => {
    console.error("[v0] Failed to load page:", errorCode, errorDescription)
    console.log("[v0] Started URL:", startUrl)
    if (isDev) {
      console.log("[v0] Make sure the Next.js dev server is running on port 3000")
      console.log("[v0] Run: npm run dev in two separate terminal windows")
    }
  })

  if (isDev) {
    mainWindow.webContents.openDevTools()
  }

  mainWindow.on("closed", () => {
    mainWindow = null
  })

  mainWindow.on("minimize", (event) => {
    event.preventDefault()
    mainWindow.hide()
  })

  mainWindow.on("close", (event) => {
    if (mainWindow && !app.isQuitting && isTrayAvailable) {
      event.preventDefault()
      mainWindow.hide()
    }
  })
}

const createTray = () => {
  try {
    tray = new Tray(path.join(__dirname, "icon.png"))

    const contextMenu = Menu.buildFromTemplate([
      {
        label: "Show",
        click: () => {
          mainWindow.show()
          mainWindow.focus()
        },
      },
      {
        label: "Quit",
        click: () => {
          app.isQuitting = true
          app.quit()
        },
      },
    ])
    tray.setContextMenu(contextMenu)
    tray.on("double-click", () => {
      mainWindow.show()
      mainWindow.focus()
    })
    tray.on("click", () => {
      if (mainWindow.isVisible()) {
        mainWindow.hide()
      } else {
        mainWindow.show()
        mainWindow.focus()
      }
    })
    isTrayAvailable = true
    console.log("[v0] Tray icon created successfully")
  } catch (e) {
    console.log("[v0] Failed to create tray icon, continuing without tray - app will minimize normally")
    isTrayAvailable = false
  }
}

const createMenu = () => {
  const template = [
    {
      label: "File",
      submenu: [
        {
          label: "Exit",
          accelerator: "CmdOrCtrl+Q",
          click: () => {
            app.isQuitting = true
            app.quit()
          },
        },
      ],
    },
    {
      label: "Edit",
      submenu: [
        { label: "Undo", accelerator: "CmdOrCtrl+Z", selector: "undo:" },
        { label: "Redo", accelerator: "Shift+CmdOrCtrl+Z", selector: "redo:" },
        { type: "separator" },
        { label: "Cut", accelerator: "CmdOrCtrl+X", selector: "cut:" },
        { label: "Copy", accelerator: "CmdOrCtrl+C", selector: "copy:" },
        { label: "Paste", accelerator: "CmdOrCtrl+V", selector: "paste:" },
      ],
    },
    {
      label: "Help",
      submenu: [
        {
          label: "About LockTalk",
          click: () => {
            // You can create an about window here
          },
        },
      ],
    },
  ]

  const menu = Menu.buildFromTemplate(template)
  Menu.setApplicationMenu(menu)
}

app.on("ready", () => {
  createWindow()
  createTray()
  createMenu()
})

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit()
  }
})

app.on("activate", () => {
  if (mainWindow === null) {
    createWindow()
  }
})

ipcMain.handle("app:minimize", () => {
  if (mainWindow) {
    mainWindow.hide()
  }
})

ipcMain.handle("app:maximize", () => {
  if (mainWindow.isMaximized()) {
    mainWindow.unmaximize()
  } else {
    mainWindow.maximize()
  }
})

ipcMain.handle("app:close", () => {
  mainWindow.close()
})

ipcMain.handle("app:get-version", () => {
  return app.getVersion()
})
