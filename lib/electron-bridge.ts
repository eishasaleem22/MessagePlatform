export const electronAPI = typeof window !== "undefined" && (window as any).electron ? (window as any).electron : null

export const isSafeElectron = () => {
  return typeof window !== "undefined" && (window as any).electron !== undefined
}

export async function minimizeWindow() {
  if (isSafeElectron()) {
    return await electronAPI.minimize()
  }
}

export async function maximizeWindow() {
  if (isSafeElectron()) {
    return await electronAPI.maximize()
  }
}

export async function closeWindow() {
  if (isSafeElectron()) {
    return await electronAPI.close()
  }
}

export async function getAppVersion() {
  if (isSafeElectron()) {
    return await electronAPI.getVersion()
  }
  return "Web Version"
}

export function isElectronApp(): boolean {
  return isSafeElectron()
}
