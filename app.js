(() => {
  const vaultScreen = document.getElementById('vaultScreen');
  const appShell = document.getElementById('appShell');
  const vaultSubtitle = document.getElementById('vaultSubtitle');
  const vaultForm = document.getElementById('vaultForm');
  const vaultPassword = document.getElementById('vaultPassword');
  const vaultPasswordConfirm = document.getElementById('vaultPasswordConfirm');
  const vaultConfirmWrap = document.getElementById('vaultConfirmWrap');
  const vaultError = document.getElementById('vaultError');
  const vaultSubmitBtn = document.getElementById('vaultSubmitBtn');

  const changePassBtn = document.getElementById('changePassBtn');
  const lockBtn = document.getElementById('lockBtn');

  const tabPanels = {
    dane: document.getElementById('tab-dane'),
    listy: document.getElementById('tab-listy'),
    ranking: document.getElementById('tab-ranking')
  };

  let state = null;
  let activeTab = 'dane';
  let mode = 'unlock'; // 'create' | 'unlock' | 'change'

  function showVaultError(msg) {
    vaultError.textContent = msg;
    vaultError.classList.remove('hidden');
  }

  function clearVaultError() {
    vaultError.textContent = '';
    vaultError.classList.add('hidden');
  }

  function setVaultMode(nextMode) {
    mode = nextMode;
    clearVaultError();
    vaultPassword.value = '';
    vaultPasswordConfirm.value = '';

    vaultScreen.classList.remove('hidden');
    appShell.classList.add('hidden');

    if (mode === 'create') {
      vaultSubtitle.textContent =
        'Ustaw hasło główne sejfu, aby szyfrować bazę kibiców i listy wyjazdowe w przeglądarce.';
      vaultConfirmWrap.classList.remove('hidden');
      vaultPasswordConfirm.required = true;
      vaultSubmitBtn.textContent = 'Utwórz i odblokuj sejf';
    } else if (mode === 'change') {
      vaultSubtitle.textContent = 'Wpisz nowe hasło główne i powtórz je, aby przefiltrować klucz sejfu.';
      vaultConfirmWrap.classList.remove('hidden');
      vaultPasswordConfirm.required = true;
      vaultSubmitBtn.textContent = 'Zapisz nowe hasło';
    } else {
      vaultSubtitle.textContent = 'Wpisz hasło główne, aby odblokować zaszyfrowaną bazę.';
      vaultConfirmWrap.classList.add('hidden');
      vaultPasswordConfirm.required = false;
      vaultSubmitBtn.textContent = 'Odblokuj sejf';
    }
  }

  async function persist() {
    if (!state || !window.GKSVault.isUnlocked()) return;
    await window.GKSVault.saveEncrypted(state);
  }

  function renderAll() {
    if (!state) return;

    const helpers = {
      persist,
      renderAll
    };

    if (window.GKSMembers) {
      window.GKSMembers.render(tabPanels.dane, state, helpers);
    }
    if (window.GKSTrips) {
      window.GKSTrips.render(tabPanels.listy, state, helpers);
    }
    if (window.GKSRanking) {
      window.GKSRanking.render(tabPanels.ranking, state);
    }
  }

  function switchTab(tabName) {
    if (!tabPanels[tabName]) return;
    activeTab = tabName;

    document.querySelectorAll('.nav-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === tabName);
    });

    Object.entries(tabPanels).forEach(([key, panel]) => {
      panel.classList.toggle('active', key === tabName);
    });

    renderAll();
  }

  function openAppShell() {
    vaultScreen.classList.add('hidden');
    appShell.classList.remove('hidden');
    switchTab(activeTab);
  }

  vaultForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearVaultError();

    const pass = vaultPassword.value;
    const confirm = vaultPasswordConfirm.value;

    if (!pass || pass.length < 4) {
      return showVaultError('Hasło musi mieć co najmniej 4 znaki.');
    }

    if (mode === 'create' || mode === 'change') {
      if (pass !== confirm) {
        return showVaultError('Hasła nie są jednakowe.');
      }
    }

    try {
      if (mode === 'create') {
        const initial = window.GKSStorage?.hasLegacyPlainData?.()
          ? window.GKSStorage.consumeLegacyPlainData()
          : window.GKSStorage.createSeedData();
        await window.GKSVault.createVault(pass, initial);
        state = initial;
        openAppShell();
      } else if (mode === 'change') {
        await window.GKSVault.changePassword(pass, state);
        openAppShell();
      } else {
        const decrypted = await window.GKSVault.unlockVault(pass);
        state = decrypted;
        openAppShell();
      }
    } catch {
      showVaultError(
        mode === 'unlock'
          ? 'Nieprawidłowe hasło lub uszkodzone dane sejfu.'
          : 'Nie udało się zapisać klucza szyfrowania.'
      );
    }
  });

  lockBtn.addEventListener('click', () => {
    window.GKSVault.lock();
    state = null;
    setVaultMode(window.GKSVault.hasVault() ? 'unlock' : 'create');
  });

  changePassBtn.addEventListener('click', () => {
    if (!state || !window.GKSVault.isUnlocked()) return;
    setVaultMode('change');
  });

  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      switchTab(btn.dataset.tab);
    });
  });

  // Start aplikacji
  if (window.GKSVault.hasVault()) {
    setVaultMode('unlock');
  } else {
    setVaultMode('create');
  }
})();
