import CryptoJS from "crypto-js";

// Uses AES-256 for symmetric encryption
export function encryptData(text: string, secretKey: string): string {
  if (!text) return "";
  return CryptoJS.AES.encrypt(text, secretKey).toString();
}

export function decryptData(cipherText: string, secretKey: string): string {
  if (!cipherText) return "";
  try {
    const bytes = CryptoJS.AES.decrypt(cipherText, secretKey);
    return bytes.toString(CryptoJS.enc.Utf8);
  } catch (error) {
    console.error("Decryption failed:", error);
    return "";
  }
}
