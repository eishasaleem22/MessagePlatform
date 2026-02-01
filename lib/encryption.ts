
/**
 * AES-GCM Encryption Utility
 * Handles client-side encryption/decryption of messages and media using Web Crypto API
 */

// Shared encryption key (in production, this should be negotiated securely)
let sharedKey: CryptoKey | null = null

/**
 * Initialize the shared encryption key (call this once at app startup)
 */
export async function initializeSharedKey(): Promise<void> {
  if (sharedKey) return

  // Generate a consistent key based on a fixed seed
  // In production, this should be negotiated between users via a key exchange protocol
  const keyMaterial = await window.crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode("shared-secret-key-for-demo-purposes-only"),
    { name: "PBKDF2" },
    false,
    ["deriveBits", "deriveKey"],
  )

  sharedKey = await window.crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: new Uint8Array(16),
      iterations: 100000,
      hash: "SHA-256",
    },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    true,
    ["encrypt", "decrypt"],
  )
}

/**
 * Get the shared encryption key
 */
export async function getSharedKey(): Promise<CryptoKey> {
  if (!sharedKey) {
    await initializeSharedKey()
  }
  return sharedKey!
}

/**
 * Generate a random 96-bit (12-byte) IV for AES-GCM
 */
export function generateIV(): Uint8Array {
  return window.crypto.getRandomValues(new Uint8Array(12))
}

/**
 * Convert Uint8Array to Base64 string
 */
export function uint8ArrayToBase64(array: Uint8Array): string {
  let binary = ""
  for (let i = 0; i < array.byteLength; i++) {
    binary += String.fromCharCode(array[i])
  }
  return btoa(binary)
}

/**
 * Convert Base64 string to Uint8Array
 */
export function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64)
  const array = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    array[i] = binary.charCodeAt(i)
  }
  return array
}

/**
 * Encrypt a message using AES-GCM
 */
export async function encryptMessage(message: string, key: CryptoKey, iv: Uint8Array): Promise<Uint8Array> {
  const encoder = new TextEncoder()
  const data = encoder.encode(message)

  const encryptedData = await window.crypto.subtle.encrypt(
    {
      name: "AES-GCM",
      // Cast to BufferSource to satisfy TS
      iv: iv as unknown as BufferSource,
    },
    key,
    data as unknown as BufferSource,
  )

  return new Uint8Array(encryptedData)
}

/**
 * Decrypt a message using AES-GCM
 */
export async function decryptMessage(ciphertext: Uint8Array, key: CryptoKey, iv: Uint8Array): Promise<string> {
  const decryptedData = await window.crypto.subtle.decrypt(
    {
      name: "AES-GCM",
      // Cast to BufferSource to satisfy TS
      iv: iv as unknown as BufferSource,
    },
    key,
    ciphertext as unknown as BufferSource,
  )

  const decoder = new TextDecoder()
  return decoder.decode(decryptedData)
}

/**
 * Encrypt a message and return Base64-encoded ciphertext and IV
 */
export async function encryptMessageForTransport(message: string): Promise<{
  ciphertext: string
  iv: string
  success: boolean
  error?: string
}> {
  try {
    const key = await getSharedKey()
    const iv = generateIV()

    const ciphertext = await encryptMessage(message, key, iv)

    const ciphertextBase64 = uint8ArrayToBase64(ciphertext)
    const ivBase64 = uint8ArrayToBase64(iv)

    console.log("✅ Text encryption successful")
    console.log("[v0] Ciphertext (Base64):", ciphertextBase64)
    console.log("[v0] IV (Base64):", ivBase64)

    return {
      ciphertext: ciphertextBase64,
      iv: ivBase64,
      success: true,
    }
  } catch (error) {
    console.error("❌ Text encryption failed", error)
    return {
      ciphertext: "",
      iv: "",
      success: false,
      error: error instanceof Error ? error.message : "Unknown encryption error",
    }
  }
}

/**
 * Decrypt a message from Base64-encoded ciphertext and IV
 */
export async function decryptMessageFromTransport(
  ciphertextBase64: string,
  ivBase64: string,
): Promise<{
  plaintext: string
  success: boolean
  error?: string
}> {
  try {
    const key = await getSharedKey()
    const ciphertext = base64ToUint8Array(ciphertextBase64)
    const iv = base64ToUint8Array(ivBase64)

    const plaintext = await decryptMessage(ciphertext, key, iv)

    console.log("✅ Text decryption successful")
    console.log("[v0] Decrypted message:", plaintext)

    return {
      plaintext,
      success: true,
    }
  } catch (error) {
    console.error("❌ Text decryption failed", error)
    return {
      plaintext: "",
      success: false,
      error: error instanceof Error ? error.message : "Unknown decryption error",
    }
  }
}

/**
 * Encrypt media file (image, video, voice, document)
 * Converts file to base64, encrypts it, and returns encrypted data with IV
 */
export async function encryptMediaFile(file: File): Promise<{
  encryptedData: string
  iv: string
  success: boolean
  error?: string
  fileName: string
  fileType: string
}> {
  try {
    const key = await getSharedKey()
    const iv = generateIV()

    // Convert file to base64
    const arrayBuffer = await file.arrayBuffer()
    const uint8Array = new Uint8Array(arrayBuffer)
    const fileBase64 = uint8ArrayToBase64(uint8Array)

    // Encrypt the base64 file data
    const encryptedData = await encryptMessage(fileBase64, key, iv)
    const encryptedDataBase64 = uint8ArrayToBase64(encryptedData)
    const ivBase64 = uint8ArrayToBase64(iv)

    console.log("✅ Media encryption successful")
    console.log("[v0] File name:", file.name)
    console.log("[v0] File type:", file.type)
    console.log("[v0] File size:", file.size)
    console.log("[v0] Encrypted data (Base64):", encryptedDataBase64.substring(0, 50) + "...")
    console.log("[v0] IV (Base64):", ivBase64)

    return {
      encryptedData: encryptedDataBase64,
      iv: ivBase64,
      success: true,
      fileName: file.name,
      fileType: file.type,
    }
  } catch (error) {
    console.error("❌ Media encryption failed", error)
    return {
      encryptedData: "",
      iv: "",
      success: false,
      error: error instanceof Error ? error.message : "Unknown encryption error",
      fileName: file.name,
      fileType: file.type,
    }
  }
}

/**
 * Decrypt media file from encrypted base64 data
 * Returns decrypted file as Blob
 */
export async function decryptMediaFile(
  encryptedDataBase64: string,
  ivBase64: string,
  fileName: string,
  fileType: string,
): Promise<{
  blob: Blob | null
  success: boolean
  error?: string
}> {
  try {
    const key = await getSharedKey()
    const encryptedData = base64ToUint8Array(encryptedDataBase64)
    const iv = base64ToUint8Array(ivBase64)

    // Decrypt the data
    const decryptedBase64 = await decryptMessage(encryptedData, key, iv)

    // Convert base64 back to Blob
    const binaryString = atob(decryptedBase64)
    const bytes = new Uint8Array(binaryString.length)
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i)
    }
    const blob = new Blob([bytes], { type: fileType })

    console.log("✅ Media decryption successful")
    console.log("[v0] Decrypted file name:", fileName)
    console.log("[v0] Decrypted file type:", fileType)
    console.log("[v0] Decrypted blob size:", blob.size)

    return {
      blob,
      success: true,
    }
  } catch (error) {
    console.error("❌ Media decryption failed", error)
    return {
      blob: null,
      success: false,
      error: error instanceof Error ? error.message : "Unknown decryption error",
    }
  }
}

/**
 * Generic JSON helpers for call/signaling encryption
 */
export async function encryptJSONForTransport(data: unknown): Promise<{
  ciphertext: string
  iv: string
  success: boolean
  error?: string
}> {
  const json = JSON.stringify(data)
  return encryptMessageForTransport(json)
}

export async function decryptJSONFromTransport(
  ciphertext: string,
  iv: string,
): Promise<{
  value: any
  success: boolean
  error?: string
}> {
  const result = await decryptMessageFromTransport(ciphertext, iv)
  if (!result.success) {
    return {
      value: null,
      success: false,
      error: result.error,
    }
  }

  try {
    const parsed = JSON.parse(result.plaintext)
    return {
      value: parsed,
      success: true,
    }
  } catch (err) {
    console.error("❌ JSON decrypt parse failed", err)
    return {
      value: null,
      success: false,
      error: err instanceof Error ? err.message : "Failed to parse decrypted JSON",
    }
  }
}

/**
 * Convert Blob to data URL for preview
 */
export function blobToDataURL(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = reject
    reader.readAsDataURL(blob)
  })
}

export function base64ToBlob(base64: string, mime: string): Blob {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

export function blobToFile(blob: Blob, fileName: string): File {
  return new File([blob], fileName, { type: blob.type });
}
