(() => {
  const PRESET_TRANSPORTS = [
    { type: 'autokar', defaultLabel: 'Autokar' },
    { type: 'pociag', defaultLabel: 'Pociąg' },
    { type: 'busiki', defaultLabel: 'Busiki' },
    { type: 'auta', defaultLabel: 'Auta' }
  ];

  let draftTitle = '';
  let draftDate = '';
  let draftTime = '';
  let draftTransports = [
    { id: 'tr_init_1', type: 'autokar', label: 'Autokar', enabled: true, normalPrice: 200, reducedPrice: 100 },
    { id: 'tr_init_2', type: 'pociag', label: 'Pociąg', enabled: false, normalPrice: 120, reducedPrice: 80 },
    { id: 'tr_init_3', type: 'busiki', label: 'Busiki', enabled: false, normalPrice: 50, reducedPrice: 10 },
    { id: 'tr_init_4', type: 'auta', label: 'Auta', enabled: false, normalPrice: 40, reducedPrice: 20 }
  ];

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function statusBadge(status, note) {
    if (status === 'paid') {
      return `<span class="badge badge-paid">Opłacone</span>`;
    }
    if (status === 'agreed') {
      const n = note ? ` — ${escapeHtml(note)}` : '';
      return `<span class="badge badge-agreed">Ugadane${n}</span>`;
    }
    return `<span class="badge badge-unpaid">Nieopłacone</span>`;
  }

  function nextStatus(current) {
    if (current === 'unpaid') return 'paid';
    if (current === 'paid') return 'agreed';
    return 'unpaid';
  }

  function formatMemberLabel(m) {
    if (!m) return 'Nieznany kibic';
    const nickPart = m.nicknames?.length ? ` [${m.nicknames.join(', ')}]` : '';
    return `${m.firstName} ${m.lastName}${nickPart} (${m.pesel})`;
  }

  function buildOrderText(trip, members) {
    const byId = new Map(members.map((m) => [m.id, m]));
    const tById = new Map((trip.transports || []).map((t) => [t.id, t]));
    const lines = [
      `${trip.title}${trip.date ? ' | ' + trip.date : ''}${trip.time ? ' ' + trip.time : ''}`,
      `Zapisani (${(trip.attendees || []).length}):`
    ];
    (trip.attendees || []).forEach((att, idx) => {
      const m = byId.get(att.memberId);
      const tr = tById.get(att.transportId);
      const trName = tr ? `${tr.label} (${att.tariff === 'reduced' ? 'ulgowy' : 'normalny'})` : '';
      lines.push(
        `${idx + 1}. ${m ? `${m.firstName} ${m.lastName}` : '?'} | PESEL: ${m?.pesel || '-'} | ${trName} | ${att.amount} zł | ${att.status}`
      );
    });
    return lines.join('\n');
  }

  function render(container, state, helpers) {
    const memberById = new Map(state.members.map((m) => [m.id, m]));

    const transportFormHtml = draftTransports
      .map((tr) => {
        const isOther = tr.type === 'inne';
        return `
          <div class="transport-box">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
              <label class="transport-check" style="flex:1;">
                <input type="checkbox" data-tr-toggle="${tr.id}" ${tr.enabled ? 'checked' : ''} />
                ${
                  isOther
                    ? `<input type="text" data-tr-label="${tr.id}" value="${escapeHtml(tr.label)}" placeholder="Nazwa opcji Inne (np. Sam bilet)" style="padding:5px 8px;font-size:13px;" />`
                    : `<span>${escapeHtml(tr.label)}</span>`
                }
              </label>
              ${
                isOther
                  ? `<button type="button" class="btn-danger btn-sm" data-tr-remove="${tr.id}">×</button>`
                  : ''
              }
            </div>
            ${
              tr.enabled
                ? `
              <div class="row-2" style="margin-top:8px;">
                <div class="field">
                  <label>Cena normalna (zł)</label>
                  <input type="number" step="1" min="0" data-tr-normal="${tr.id}" value="${Number(tr.normalPrice ?? 0)}" />
                </div>
                <div class="field">
                  <label>Cena ulgowa (zł)</label>
                  <input type="number" step="1" min="0" data-tr-reduced="${tr.id}" value="${Number(tr.reducedPrice ?? 0)}" />
                </div>
              </div>
            `
                : ''
            }
          </div>
        `;
      })
      .join('');

    const tripsHtml = !(state.trips || []).length
      ? `<div class="card"><p class="muted">Brak list wyjazdowych. Dodaj pierwszą powyżej.</p></div>`
      : (state.trips || [])
          .map((trip) => {
            const activeTransports = (trip.transports || []).filter((t) => t.enabled !== false);
            const attendees = trip.attendees || [];
            const trMap = new Map(activeTransports.map((t) => [t.id, t]));

            const totalPlanned = attendees.reduce((s, a) => s + Number(a.amount || 0), 0);
            const totalPaid = attendees
              .filter((a) => a.status === 'paid')
              .reduce((s, a) => s + Number(a.amount || 0), 0);
            const agreedCount = attendees.filter((a) => a.status === 'agreed').length;
            const unpaidCount = attendees.filter((a) => a.status === 'unpaid').length;

            const transportSummary = activeTransports
              .map((tr) => {
                const count = attendees.filter((a) => a.transportId === tr.id).length;
                return `<span class="chip">${escapeHtml(tr.label)}: <strong>${count}</strong> (N: ${tr.normalPrice} zł / U: ${tr.reducedPrice} zł)</span>`;
              })
              .join('');

            const memberOptionsHtml = state.members
              .map((m) => `<option value="${m.id}">${escapeHtml(formatMemberLabel(m))}</option>`)
              .join('');

            const transportOptionsHtml = activeTransports
              .map(
                (tr) =>
                  `<option value="${tr.id}" data-normal="${tr.normalPrice}" data-reduced="${tr.reducedPrice}">${escapeHtml(tr.label)} (N: ${tr.normalPrice} zł / U: ${tr.reducedPrice} zł)</option>`
              )
              .join('');

            const firstTr = activeTransports[0];
            const defaultAmount = firstTr ? Number(firstTr.normalPrice ?? 0) : 0;

            const attendeesHtml = !attendees.length
              ? `<p class="muted">Brak zapisanych osób na ten wyjazd.</p>`
              : attendees
                  .map((att) => {
                    const m = memberById.get(att.memberId);
                    const tr = trMap.get(att.transportId);
                    const tariffLabel = att.tariff === 'reduced' ? 'Ulgowy' : 'Normalny';
                    return `
                      <div class="attendee-row">
                        <div>
                          <div style="font-weight:700;">${escapeHtml(m ? `${m.firstName} ${m.lastName}` : 'Usunięty kibic')} <span class="muted">• ${escapeHtml(m?.pesel || '')}</span></div>
                          <div class="muted">${escapeHtml(tr?.label || 'Transport')} • ${tariffLabel} • <strong>${Number(att.amount || 0)} zł</strong></div>
                          <div style="margin-top:4px;">${statusBadge(att.status, att.note)}</div>
                        </div>
                        <div class="actions-inline">
                          <button type="button" class="btn-ghost btn-sm" data-cycle-status="${trip.id}:${att.id}">Zmień status</button>
                          <button type="button" class="btn-danger btn-sm" data-del-att="${trip.id}:${att.id}">×</button>
                        </div>
                      </div>
                    `;
                  })
                  .join('');

            return `
              <div class="card card-accent-gold">
                <div class="section-header">
                  <div>
                    <div class="muted">${escapeHtml(trip.date || '')} ${escapeHtml(trip.time || '')}</div>
                    <h3 class="section-title" style="font-size:22px;">${escapeHtml(trip.title)}</h3>
                  </div>
                  <div class="actions-inline">
                    <button type="button" class="btn-ghost btn-sm" data-copy-order="${trip.id}">Kopiuj listę</button>
                    <button type="button" class="btn-danger btn-sm" data-del-trip="${trip.id}">Usuń</button>
                  </div>
                </div>

                <div class="chips" style="margin-bottom:8px;">${transportSummary}</div>
                <div class="muted" style="margin-bottom:10px;">
                  Zapisanych: <strong>${attendees.length}</strong> • Opłacone: <strong>${totalPaid} zł</strong> / <strong>${totalPlanned} zł</strong> • Nieopłacone: <strong>${unpaidCount}</strong> • Ugadane: <strong>${agreedCount}</strong>
                </div>

                <form class="stack-gap transport-box" data-add-att-form="${trip.id}">
                  <div style="font-weight:700;font-size:12px;text-transform:uppercase;color:var(--gold);">Dopisz kibica z bazy</div>
                  <div class="field">
                    <label>Kibic</label>
                    <select name="memberId" required>${memberOptionsHtml}</select>
                  </div>
                  <div class="row-2">
                    <div class="field">
                      <label>Transport</label>
                      <select name="transportId">${transportOptionsHtml}</select>
                    </div>
                    <div class="field">
                      <label>Taryfa</label>
                      <select name="tariff">
                        <option value="normal">Normalny</option>
                        <option value="reduced">Ulgowy</option>
                      </select>
                    </div>
                  </div>
                  <div class="row-2">
                    <div class="field">
                      <label>Kwota (zł)</label>
                      <input type="number" name="amount" step="1" min="0" value="${defaultAmount}" required />
                    </div>
                    <div class="field">
                      <label>Status płatności</label>
                      <select name="status">
                        <option value="unpaid">Nieopłacone</option>
                        <option value="paid">Opłacone</option>
                        <option value="agreed">Ugadane</option>
                      </select>
                    </div>
                  </div>
                  <div class="field">
                    <label>Opis (np. przy statusie Ugadane)</label>
                    <input type="text" name="note" placeholder="np. Płaci w busie / zaliczka 50 zł" />
                  </div>
                  <button type="submit" class="btn-green btn-sm">Dodaj do listy wyjazdowej</button>
                </form>

                <div style="margin-top:8px;">${attendeesHtml}</div>
              </div>
            `;
          })
          .join('');

    container.innerHTML = `
      <div class="card card-accent-green">
        <div class="section-header">
          <h2 class="section-title">Nowa lista wyjazdowa</h2>
          <button type="button" id="addOtherTransportBtn" class="btn-ghost btn-sm">+ Dodaj opcję „Inne”</button>
        </div>
        <form id="tripForm" class="stack-gap">
          <div class="field">
            <label for="tripTitle">Tytuł wyjazdu</label>
            <input id="tripTitle" type="text" required value="${escapeHtml(draftTitle)}" placeholder="np. Wyjazd — Dzielnica" />
          </div>
          <div class="row-2">
            <div class="field">
              <label for="tripDate">Data</label>
              <input id="tripDate" type="date" value="${escapeHtml(draftDate)}" />
            </div>
            <div class="field">
              <label for="tripTime">Godzina</label>
              <input id="tripTime" type="time" value="${escapeHtml(draftTime)}" />
            </div>
          </div>
          <div class="field">
            <label>Transport i ceny (normalna / ulgowa)</label>
            ${transportFormHtml}
          </div>
          <p id="tripError" class="error-text hidden"></p>
          <button type="submit" class="btn-gold">Utwórz listę wyjazdową</button>
        </form>
      </div>

      ${tripsHtml}
    `;

    container.querySelector('#tripTitle').oninput = (e) => {
      draftTitle = e.target.value;
    };
    container.querySelector('#tripDate').oninput = (e) => {
      draftDate = e.target.value;
    };
    container.querySelector('#tripTime').oninput = (e) => {
      draftTime = e.target.value;
    };

    container.querySelectorAll('[data-tr-toggle]').forEach((cb) => {
      cb.onchange = () => {
        const item = draftTransports.find((t) => t.id === cb.dataset.trToggle);
        if (item) item.enabled = cb.checked;
        render(container, state, helpers);
      };
    });

    container.querySelectorAll('[data-tr-label]').forEach((inp) => {
      inp.oninput = () => {
        const item = draftTransports.find((t) => t.id === inp.dataset.trLabel);
        if (item) item.label = inp.value;
      };
    });

    container.querySelectorAll('[data-tr-normal]').forEach((inp) => {
      inp.oninput = () => {
        const item = draftTransports.find((t) => t.id === inp.dataset.trNormal);
        if (item) item.normalPrice = Number(inp.value || 0);
      };
    });

    container.querySelectorAll('[data-tr-reduced]').forEach((inp) => {
      inp.oninput = () => {
        const item = draftTransports.find((t) => t.id === inp.dataset.trReduced);
        if (item) item.reducedPrice = Number(inp.value || 0);
      };
    });

    container.querySelectorAll('[data-tr-remove]').forEach((btn) => {
      btn.onclick = () => {
        draftTransports = draftTransports.filter((t) => t.id !== btn.dataset.trRemove);
        render(container, state, helpers);
      };
    });

    container.querySelector('#addOtherTransportBtn').onclick = () => {
      draftTransports.push({
        id: 'tr_other_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
        type: 'inne',
        label: 'Inne',
        enabled: true,
        normalPrice: 0,
        reducedPrice: 0
      });
      render(container, state, helpers);
    };

    container.querySelector('#tripForm').onsubmit = async (e) => {
      e.preventDefault();
      const title = container.querySelector('#tripTitle').value.trim();
      const chosen = draftTransports
        .filter((t) => t.enabled)
        .map((t) => ({
          id: 'tr_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
          type: t.type,
          label: (t.label || 'Inne').trim() || 'Inne',
          enabled: true,
          normalPrice: Number(t.normalPrice || 0),
          reducedPrice: Number(t.reducedPrice || 0)
        }));

      const errEl = container.querySelector('#tripError');
      if (!title) {
        errEl.textContent = 'Podaj tytuł listy wyjazdowej.';
        errEl.classList.remove('hidden');
        return;
      }
      if (!chosen.length) {
        errEl.textContent = 'Zaznacz lub dodaj przynajmniej jedną opcję transportu.';
        errEl.classList.remove('hidden');
        return;
      }

      state.trips = state.trips || [];
      state.trips.unshift({
        id: 'trip_' + Date.now(),
        title,
        date: container.querySelector('#tripDate').value,
        time: container.querySelector('#tripTime').value,
        transports: chosen,
        attendees: []
      });

      draftTitle = '';
      draftDate = '';
      draftTime = '';
      await helpers.persist();
      helpers.renderAll();
    };

    container.querySelectorAll('[data-add-att-form]').forEach((form) => {
      const tripId = form.dataset.addAttForm;
      const trip = (state.trips || []).find((t) => t.id === tripId);
      const trSelect = form.querySelector('select[name="transportId"]');
      const tariffSelect = form.querySelector('select[name="tariff"]');
      const amountInput = form.querySelector('input[name="amount"]');

      const syncSuggestedPrice = () => {
        if (!trip || !trSelect || !tariffSelect || !amountInput) return;
        const tr = (trip.transports || []).find((x) => x.id === trSelect.value);
        if (!tr) return;
        amountInput.value = tariffSelect.value === 'reduced' ? Number(tr.reducedPrice || 0) : Number(tr.normalPrice || 0);
      };

      trSelect?.addEventListener('change', syncSuggestedPrice);
      tariffSelect?.addEventListener('change', syncSuggestedPrice);

      form.onsubmit = async (e) => {
        e.preventDefault();
        if (!trip) return;
        const fd = new FormData(form);
        const memberId = String(fd.get('memberId') || '');
        if (!memberId) return;

        trip.attendees = trip.attendees || [];
        trip.attendees.push({
          id: 'att_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
          memberId,
          transportId: String(fd.get('transportId') || ''),
          tariff: String(fd.get('tariff') || 'normal'),
          amount: Number(fd.get('amount') || 0),
          status: String(fd.get('status') || 'unpaid'),
          note: String(fd.get('note') || '').trim()
        });

        await helpers.persist();
        helpers.renderAll();
      };
    });

    container.querySelectorAll('[data-cycle-status]').forEach((btn) => {
      btn.onclick = async () => {
        const [tripId, attId] = btn.dataset.cycleStatus.split(':');
        const trip = (state.trips || []).find((t) => t.id === tripId);
        const att = trip?.attendees?.find((a) => a.id === attId);
        if (!att) return;
        att.status = nextStatus(att.status);
        await helpers.persist();
        helpers.renderAll();
      };
    });

    container.querySelectorAll('[data-del-att]').forEach((btn) => {
      btn.onclick = async () => {
        const [tripId, attId] = btn.dataset.delAtt.split(':');
        const trip = (state.trips || []).find((t) => t.id === tripId);
        if (!trip) return;
        trip.attendees = (trip.attendees || []).filter((a) => a.id !== attId);
        await helpers.persist();
        helpers.renderAll();
      };
    });

    container.querySelectorAll('[data-del-trip]').forEach((btn) => {
      btn.onclick = async () => {
        state.trips = (state.trips || []).filter((t) => t.id !== btn.dataset.delTrip);
        await helpers.persist();
        helpers.renderAll();
      };
    });

    container.querySelectorAll('[data-copy-order]').forEach((btn) => {
      btn.onclick = async () => {
        const trip = (state.trips || []).find((t) => t.id === btn.dataset.copyOrder);
        if (!trip) return;
        const text = buildOrderText(trip, state.members);
        try {
          await navigator.clipboard.writeText(text);
          btn.textContent = 'Skopiowano!';
          setTimeout(() => {
            btn.textContent = 'Kopiuj listę';
          }, 1500);
        } catch {
          alert(text);
        }
      };
    });
  }

  window.GKSTrips = { render };
})();
