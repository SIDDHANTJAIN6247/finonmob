// Biometric Authentication Utility
const BIOMETRIC_KEY = 'af_biometric_v1';

export async function registerBiometric(firmName, role) {
  if (!isBiometricAvailable()) {
    throw new Error('Biometric not available');
  }

  try {
    const credential = await navigator.credentials.create({
      publicKey: {
        challenge: new Uint8Array(32),
        rp: {
          name: 'AutoFinance',
          id: window.location.hostname,
        },
        user: {
          id: new Uint8Array(16),
          name: firmName,
          displayName: firmName,
        },
        pubKeyCredParams: [
          { alg: -7, type: 'public-key' },
          { alg: -257, type: 'public-key' },
        ],
        authenticatorSelection: {
          authenticatorAttachment: 'platform',
          userVerification: 'preferred',
        },
        attestation: 'direct',
      },
    });

    if (credential) {
      const biometricData = {
        id: credential.id,
        firmName,
        role,
        registeredDate: new Date().toISOString(),
        rawId: Array.from(new Uint8Array(credential.rawId)),
      };
      localStorage.setItem(BIOMETRIC_KEY, JSON.stringify(biometricData));
      return true;
    }
    return false;
  } catch (error) {
    console.error('Biometric registration failed:', error);
    throw error;
  }
}

export async function authenticateWithBiometric() {
  if (!isBiometricAvailable()) {
    throw new Error('Biometric not available');
  }

  try {
    const biometricData = JSON.parse(localStorage.getItem(BIOMETRIC_KEY) || 'null');
    if (!biometricData) {
      throw new Error('No biometric credentials registered');
    }

    const assertion = await navigator.credentials.get({
      publicKey: {
        challenge: new Uint8Array(32),
        allowCredentials: [
          {
            id: new Uint8Array(biometricData.rawId),
            type: 'public-key',
          },
        ],
        userVerification: 'preferred',
      },
    });

    if (assertion) {
      return {
        firmName: biometricData.firmName,
        role: biometricData.role,
      };
    }
    throw new Error('Authentication failed');
  } catch (error) {
    console.error('Biometric authentication failed:', error);
    throw error;
  }
}

export function isBiometricAvailable() {
  return window.PublicKeyCredential !== undefined && navigator.credentials !== undefined;
}

export function getBiometricCredentials() {
  try {
    return JSON.parse(localStorage.getItem(BIOMETRIC_KEY) || 'null');
  } catch {
    return null;
  }
}

export function clearBiometricCredentials() {
  localStorage.removeItem(BIOMETRIC_KEY);
}
