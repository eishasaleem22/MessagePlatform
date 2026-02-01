import { contextBridge, ipcRenderer } from "electron"

contextBridge.exposeInMainWorld("electron", {
  minimize: () => ipcRenderer.invoke("app:minimize"),
  maximize: () => ipcRenderer.invoke("app:maximize"),
  close: () => ipcRenderer.invoke("app:close"),
  getVersion: () => ipcRenderer.invoke("app:get-version"),

  onMessage: (callback) => ipcRenderer.on("message", callback),
})
