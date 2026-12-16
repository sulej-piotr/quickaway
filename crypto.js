(() => {
  const STORAGE_KEY = 'gks_dzielnica_vault_v1';
  const PBKDF2_ITERATIONS = 250000;

  let activeKey = null;
  let activeSalt = null;

  const enc = new TextEncoder();
  const dec = new TextDecoder();

  function toBase64(bytes) {
    let bin = '';
    const arr = new Uint8Array(bytes);
    for (let i = 0; i < arr.length; i++) {
      bin += String.fromCharCode(arr[i]);
    }
    return btoa(bin);
  }

  function fromBase64(b64) {
    const bin = atob(b64);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      arr[i] = bin.charCodeAt(i);
    }
    return arr;
  }

  async function deriveKey(password, saltBytes) {
    const baseKey = await crypto.subtle.importKey(
      'raw',
      enc.encode(password),
      'PBKDF2',
      false,
      ['deriveKey']
    );

    return crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: saltBytes,
        iterations: PBKDF2_ITERATIONS,
        hash: 'SHA-256'
      },
      baseKey,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  }

  function hasVault() {
    return Boolean(localStorage.getItem(STORAGE_KEY));
  }

  function isUnlocked() {
    return activeKey !== null && activeSalt !== null;
  }

  function lock() {
    activeKey = null;
    activeSalt = null;
  }

  async function saveEncrypted(dataObj) {
    if (!isUnlocked()) {
      throw new Error('Sejf jest zablokowany.');
    }

    const iv = crypto.getRandomValues(new Uint8Array(12));
    const plaintext = enc.encode(JSON.stringify(dataObj));
    const cipherBuffer = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      activeKey,
      plaintext
    );

    const payload = {
      v: 1,
      iter: PBKDF2_ITERATIONS,
      salt: toBase64(activeSalt),
      iv: toBase64(iv),
      data: toBase64(cipherBuffer)
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  }

  async function createVault(password, initialData) {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const key = await deriveKey(password, salt);
    activeSalt = salt;
    activeKey = key;
    await saveEncrypted(initialData);
  }

  async function unlockVault(password) {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      throw new Error('Brak zapisanego sejfu.');
    }

    const payload = JSON.parse(raw);
    const salt = fromBase64(payload.salt);
    const iv = fromBase64(payload.iv);
    const cipher = fromBase64(payload.data);

    const key = await deriveKey(password, salt);
    const plainBuffer = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv },
      key,
      cipher
    );

    activeSalt = salt;
    activeKey = key;
    return JSON.parse(dec.decode(plainBuffer));
  }

  async function changePassword(newPassword, currentData) {
    if (!isUnlocked()) {
      throw new Error('Najpierw odblokuj sejf.');
    }
    const newSalt = crypto.getRandomValues(new Uint8Array(16));
    const newKey = await deriveKey(newPassword, newSalt);
    activeSalt = newSalt;
    activeKey = newKey;
    await saveEncrypted(currentData);
  }

  window.GKSVault = {
    hasVault,
    isUnlocked,
    lock,
    createVault,
    unlockVault,
    saveEncrypted,
    changePassword
  };
})();
