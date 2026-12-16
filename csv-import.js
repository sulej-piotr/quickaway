(() => {
  function parseNicknames(raw) {
    return String(raw || '')
      .split(/[,;\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);
  }

  function isValidPesel(pesel) {
    return /^\d{11}$/.test(String(pesel || '').trim());
  }

  function parseCsv(text) {
    const lines = String(text || '')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (!lines.length) return [];

    const first = lines[0];
    const delim = (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ';' : ',';

    const splitLine = (line) => {
      const cells = [];
      let current = '';
      let quoted = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') {
          quoted = !quoted;
        } else if (ch === delim && !quoted) {
          cells.push(current.trim());
          current = '';
        } else {
          current += ch;
        }
      }
      cells.push(current.trim());
      return cells;
    };

    const headerCells = splitLine(first).map((c) => c.toLowerCase());
    const hasHeader = headerCells.some((c) =>
      ['imie', 'imię', 'nazwisko', 'pesel', 'ksywki', 'ksywka'].includes(c)
    );
    const rows = hasHeader ? lines.slice(1) : lines;

    return rows.map((line, idx) => {
      const cols = splitLine(line);
      return {
        idx,
        nicknames: parseNicknames(cols[0] || ''),
        firstName: cols[1] || '',
        lastName: cols[2] || '',
        pesel: (cols[3] || '').replace(/\D/g, ''),
        comment: cols[4] || ''
      };
    });
  }

  function importRows(state, rows) {
    const seenPesels = new Set(state.members.map((m) => m.pesel));
    let added = 0;
    let skipped = 0;

    for (const row of rows || []) {
      if (!row.firstName || !row.lastName || !isValidPesel(row.pesel) || seenPesels.has(row.pesel)) {
        skipped += 1;
        continue;
      }
      seenPesels.add(row.pesel);
      state.members.unshift({
        id: 'm_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        firstName: row.firstName,
        lastName: row.lastName,
        pesel: row.pesel,
        nicknames: row.nicknames || [],
        comment: row.comment || ''
      });
      added += 1;
    }

    return { added, skipped };
  }

  window.GKSCsvImport = {
    parseCsv,
    importRows
  };
})();
