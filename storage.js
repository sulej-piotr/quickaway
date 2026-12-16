(() => {
  const LEGACY_KEY = 'gks_dzielnica_plain_v1';

  function createSeedData() {
    return {
      members: [
        {
          id: 'm1',
          firstName: 'Kamil',
          lastName: 'Nowak',
          pesel: '95041201234',
          nicknames: ['Kamyk', 'Dzielnica'],
          comment: 'Zawsze na zbiórce 30 min wcześniej'
        },
        {
          id: 'm2',
          firstName: 'Mateusz',
          lastName: 'Kowalczyk',
          pesel: '98110305678',
          nicknames: ['Mati'],
          comment: 'Ulgowy szkolny/studencki'
        }
      ],
      trips: [
        {
          id: 't1',
          title: 'Wyjazd ligowy — Sektor Gości',
          date: '2026-05-10',
          time: '17:30',
          transports: [
            { id: 'tr1', type: 'autokar', label: 'Autokar', normalPrice: 140, reducedPrice: 100 },
            { id: 'tr2', type: 'pociag', label: 'Pociąg', normalPrice: 90, reducedPrice: 60 }
          ],
          attendees: [
            {
              id: 'a1',
              memberId: 'm1',
              transportId: 'tr1',
              tariff: 'normal',
              amount: 140,
              status: 'paid',
              note: ''
            },
            {
              id: 'a2',
              memberId: 'm2',
              transportId: 'tr2',
              tariff: 'reduced',
              amount: 60,
              status: 'agreed',
              note: 'Płaci w piątek po wypłacie'
            }
          ]
        }
      ]
    };
  }

  function hasLegacyPlainData() {
    return Boolean(localStorage.getItem(LEGACY_KEY));
  }

  function consumeLegacyPlainData() {
    const raw = localStorage.getItem(LEGACY_KEY);
    localStorage.removeItem(LEGACY_KEY);
    if (!raw) return createSeedData();
    try {
      return JSON.parse(raw);
    } catch {
      return createSeedData();
    }
  }

  window.GKSStorage = {
    createSeedData,
    hasLegacyPlainData,
    consumeLegacyPlainData
  };
})();
