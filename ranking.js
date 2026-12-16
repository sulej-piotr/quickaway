(() => {
  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function render(container, state) {
    const members = state.members || [];
    const trips = state.trips || [];

    const statsByMember = new Map();
    members.forEach((m) => {
      statsByMember.set(m.id, {
        member: m,
        tripsCount: 0,
        paidAmount: 0,
        agreedCount: 0,
        unpaidCount: 0
      });
    });

    trips.forEach((trip) => {
      const uniqueInTrip = new Set();
      (trip.attendees || []).forEach((att) => {
        const entry = statsByMember.get(att.memberId);
        if (!entry) return;
        if (!uniqueInTrip.has(att.memberId)) {
          uniqueInTrip.add(att.memberId);
          entry.tripsCount += 1;
        }
        const amt = Number(att.amount || 0);
        if (att.status === 'paid') entry.paidAmount += amt;
        else if (att.status === 'agreed') entry.agreedCount += 1;
        else entry.unpaidCount += 1;
      });
    });

    const ranked = Array.from(statsByMember.values()).sort((a, b) => {
      if (b.tripsCount !== a.tripsCount) return b.tripsCount - a.tripsCount;
      if (b.paidAmount !== a.paidAmount) return b.paidAmount - a.paidAmount;
      return `${a.member.lastName} ${a.member.firstName}`.localeCompare(
        `${b.member.lastName} ${b.member.firstName}`,
        'pl'
      );
    });

    const maxTrips = Math.max(1, ...ranked.map((r) => r.tripsCount));

    const rowsHtml = !ranked.length
      ? `<p class="muted">Brak kibiców w bazie. Dodaj osoby w zakładce Dane.</p>`
      : ranked
          .map((item, idx) => {
            const pct = Math.round((item.tripsCount / maxTrips) * 100);
            const nick = item.member.nicknames?.length ? ` (${item.member.nicknames.join(', ')})` : '';
            return `
              <div class="rank-row">
                <div class="rank-pos">#${idx + 1}</div>
                <div style="flex:1;min-width:0;">
                  <div style="font-weight:700;">${escapeHtml(item.member.firstName)} ${escapeHtml(item.member.lastName)}<span class="muted">${escapeHtml(nick)}</span></div>
                  <div class="muted">Wyjazdy: <strong>${item.tripsCount}</strong> • Opłacone: <strong>${item.paidAmount} zł</strong> • Ugadane: ${item.agreedCount} • Nieopłacone: ${item.unpaidCount}</div>
                  <div class="progress-track">
                    <div class="progress-fill" style="width:${pct}%;"></div>
                  </div>
                </div>
              </div>
            `;
          })
          .join('');

    container.innerHTML = `
      <div class="card card-accent-gold">
        <div class="section-header">
          <h2 class="section-title">Ranking wyjazdowy (${trips.length} ${trips.length === 1 ? 'wyjazd' : 'wyjazdów'})</h2>
        </div>
        ${rowsHtml}
      </div>
    `;
  }

  window.GKSRanking = { render };
})();
