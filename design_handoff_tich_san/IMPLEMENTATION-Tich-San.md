# Implementation: Tích sản cổ phiếu — 2 chế độ (Kỳ vọng / Lịch sử)

File chính: `Tinh Lai Suat.dc.html`. Tài liệu này chứa đầy đủ **business logic, code JS và template/CSS** để implement toàn bộ update.

## 1. Kiến trúc & điều hướng

- `?tool=dca` → chế độ **KỲ VỌNG**: người dùng nhập giả định (tăng giá, cổ tức, số năm, lãi tiết kiệm, vàng REALTIME). Kèm bảng "Nếu bạn đã tích sản trong quá khứ?" — backtest mọi mã.
- `?tool=dca&ma=FPT` → chế độ **LỊCH SỬ** ("Kế hoạch tích sản FPT"): mô phỏng bằng dữ liệu quá khứ thật theo từng năm (giá, cổ tức đã chia, lãi tiết kiệm, vàng SJC), chọn **Từ năm → Đến năm**. Không có input giả định.
- Click 1 dòng bảng backtest → `location.href = 'Tinh%20Lai%20Suat.dc.html?tool=dca&ma=' + code`.
- Trong template, 2 nhánh render bằng `sc-if hasMa / noMa`; các khối dùng chung (thẻ kết quả, 2 thẻ so sánh, chart `ec-dca`, bảng mốc năm) là 1 markup, nội dung đổ từ object `mode`.

## 2. Business logic

### 2.1 Mô phỏng DCA kỳ vọng (`_accSim`)
- Bước **tháng**. Giá tăng lãi kép tháng từ CAGR kỳ vọng: `gM = (1+tang/100)^(1/12)`.
- Cổ tức tháng = số CP × giá × (div%/12); **DRIP**: cộng vào tiền góp mua thêm ngay tháng đó.
- Đơn vị: tiền = triệu đồng, giá = nghìn đồng → quy đổi `shares = tiền*1000/giá`.
- Chuỗi năm: vốn gốc `cArr`, giá trị `vArr`, cổ tức luỹ kế `dArr` (cho chart + bảng).

### 2.2 Mô phỏng lịch sử (`_accSimHist`)
- **Neo giá tại 2026 = giá hiện tại**, suy ngược về quá khứ: `price[y-1] = price[y] / (1 + ret(y)/100)` — giá cuối kỳ luôn khớp hôm nay.
- Lợi suất năm `_stockRet(code,y)` = CAGR mã + độ lệch thị trường `dev[y]` + nhiễu định danh theo hash mã (±5) → mỗi mã một đường giá riêng, tái lập được.
- Tỷ suất cổ tức năm `_divYield(code,y)` = base × hệ số 0.6–1.4 theo (hash+năm) → lịch sử chi trả không đều.
- Trong mỗi năm: nội suy giá theo tháng, DRIP như trên. Trả về `years` (nhãn năm thật).
- Khi có dữ liệu thật: thay `_stockRet`/`_divYield` bằng lookup — interface giữ nguyên.

### 2.3 So sánh tiết kiệm & vàng
- Kỳ vọng: lãi phẳng `dSav`/`dGold` qua `_accSim(init, mon, 100, rate, 0, nam)`. Vàng có nút REALTIME: CAGR từ hiệu suất SJC 10/5/3/1 năm (chọn mốc ≤ số năm), đồng bộ trang Giá Vàng.
- Lịch sử: `_rateSim` — cùng dòng tiền, lãi suất **từng năm** từ `_histTables()` (sav/gold), nhãn "· lịch sử (TB x%/năm)".

### 2.4 Ràng buộc
- `toY` clamp [listed+1, 2026]; `fromY` clamp [listed, toY−1]; năm lên sàn chặn dưới 2006.
- `dNam` ≤ 40. Input rỗng/âm → default qua `num(v,d)`. ROI = lãi/vốn góp (0 nếu vốn = 0).
- `fmtM`: ≥1000 triệu → "x,xx tỷ đồng", ngược lại "x triệu đồng".

## 3. Code — state & khởi tạo

```js
state = { calcP: 100, calcR: 8, calcY: 10,
    tool: (new URLSearchParams(location.search).get('tool')) || 'calc',
    bGia: 3000, bTT: 20, bLai: 9, bHan: 20, bBT: 12, bTG: 5,
    rThue: 10, rTang: 6, rLdt: 9, rNam: 20,
    dInit: 100, dMon: 1, dGia: 50, dTang: 10, dDiv: 4, dNam: 10, dSav: 5.5, dGold: 8, dGoldAuto: true, dFrom: 2016, dTo: 2026,
    hInit: 100, hMon: 1, hYears: 0, hCode: '' };

componentDidMount() {
  const w = () => { if (window.FV) FV.boot(this); else setTimeout(w, 60); }; w();
  const ma = new URLSearchParams(location.search).get('ma');
  if (ma) {
    const rec = this._db().find(r => r[0] === ma.toUpperCase());
    if (rec) this.setState({ dSel: rec[0], dGia: rec[2], dFrom: Math.max(rec[1], 2016) });
  }
}
```

## 4. Code — engine tính toán & dữ liệu

```js
_accSim(init, mon, gia, tang, div, nam) {
  const gM = Math.pow(1 + tang / 100, 1 / 12), dM = div / 100 / 12;
  let shares = init * 1000 / gia, contrib = init, divTot = 0, price = gia;
  const cArr = [init], vArr = [init], dArr = [0];
  for (let m = 1; m <= nam * 12; m++) {
    price = gia * Math.pow(gM, m);
    const cash = shares * price * dM / 1000;      // cổ tức tháng (triệu)
    divTot += cash;
    shares += (mon + cash) * 1000 / price;        // góp + cổ tức mua thêm
    contrib += mon;
    if (m % 12 === 0) { cArr.push(contrib); vArr.push(shares * price / 1000); dArr.push(divTot); }
  }
  const value = shares * price / 1000;
  return { nam, contrib, divTot, shares, priceEnd: price, value, profit: value - contrib, cArr, vArr, dArr };
}

_histTables() {
  // Lãi suất tiết kiệm 12T và biến động giá vàng SJC theo từng năm (%/năm) — dữ liệu minh hoạ theo lịch sử
  return {
    sav: { 2006: 8.4, 2007: 8.6, 2008: 14.0, 2009: 8.5, 2010: 11.5, 2011: 14.0, 2012: 11.0, 2013: 7.5, 2014: 6.5, 2015: 6.0, 2016: 6.5, 2017: 6.8, 2018: 7.0, 2019: 7.0, 2020: 5.8, 2021: 5.5, 2022: 7.4, 2023: 5.0, 2024: 4.7, 2025: 4.8, 2026: 5.5 },
    gold: { 2006: 27, 2007: 27, 2008: 6, 2009: 64, 2010: 30, 2011: 24, 2012: 0.4, 2013: -25, 2014: -1.7, 2015: -4, 2016: 11, 2017: 5, 2018: 3, 2019: 16, 2020: 30, 2021: -0.4, 2022: 14, 2023: 11, 2024: 44, 2025: 38, 2026: 15 },
    dev: { 2006: 40, 2007: 8, 2008: -58, 2009: 38, 2010: -14, 2011: -30, 2012: 6, 2013: 10, 2014: -4, 2015: -2, 2016: 4, 2017: 28, 2018: -22, 2019: -6, 2020: 4, 2021: 24, 2022: -40, 2023: 2, 2024: 4, 2025: 8, 2026: 2 }
  };
}

_hash(code) { let h = 0; for (const c of (code || 'XX')) h = (h * 31 + c.charCodeAt(0)) % 97; return h; }

_stockRet(code, y, cagr) { return cagr + (this._histTables().dev[y] || 0) + (((this._hash(code) + y * 7) % 11) - 5); }

_divYield(code, y, base) { return base * (0.6 + ((this._hash(code) + y) % 5) * 0.2); }

_accSimHist(init, mon, code, cagr, divBase, priceNow, fromY, toY) {
  // Giá neo tại 2026 = giá hiện tại, suy ngược về quá khứ theo biến động từng năm
  const price = { 2026: priceNow };
  for (let y = 2026; y > fromY; y--) price[y - 1] = price[y] / (1 + this._stockRet(code, y, cagr) / 100);
  let shares = init * 1000 / price[fromY], contrib = init, divTot = 0, p = price[fromY];
  const cArr = [init], vArr = [init], dArr = [0], years = [fromY];
  for (let y = fromY + 1; y <= toY; y++) {
    const gM = Math.pow(price[y] / price[y - 1], 1 / 12), dyM = this._divYield(code, y, divBase) / 100 / 12;
    for (let m = 1; m <= 12; m++) {
      p = price[y - 1] * Math.pow(gM, m);
      const cash = shares * p * dyM / 1000;
      divTot += cash; shares += (mon + cash) * 1000 / p; contrib += mon;
    }
    years.push(y); cArr.push(contrib); vArr.push(shares * p / 1000); dArr.push(divTot);
  }
  const value = shares * p / 1000;
  return { fromY, toY, nam: toY - fromY, years, contrib, divTot, shares, priceEnd: p, value, profit: value - contrib, cArr, vArr, dArr };
}

_rateSim(init, mon, table, fromY, toY) {
  let val = init, sum = 0; const arr = [init];
  for (let y = fromY + 1; y <= toY; y++) {
    const r = table[y] != null ? table[y] : 6; sum += r;
    const rM = Math.pow(1 + r / 100, 1 / 12);
    for (let m = 0; m < 12; m++) val = val * rM + mon;
    arr.push(val);
  }
  return { arr, avg: toY > fromY ? sum / (toY - fromY) : 0 };
}

_db() {
  // [mã, năm lên sàn, giá hiện tại (nghìn), CAGR giá %/năm, cổ tức tiền mặt %/năm, màu logo] — dữ liệu minh hoạ
  return [
    ['FPT', 2006, 132.5, 18, 2.0, '#1f6fd4'], ['VNM', 2006, 65.4, 12, 5.0, '#3aa9e0'],
    ['HPG', 2007, 28.9, 15, 1.0, '#2565c7'], ['VCB', 2009, 92.1, 16, 1.0, '#0e9f6e'],
    ['MWG', 2014, 61.3, 20, 1.5, '#e8b931'], ['MBB', 2011, 24.6, 14, 3.0, '#3450a3'],
    ['SSI', 2006, 36.8, 11, 3.0, '#d4a017'], ['GAS', 2012, 78.2, 9, 6.0, '#1e9edb'],
    ['REE', 2000, 68.5, 12, 4.0, '#c0392b'], ['VIC', 2007, 44.2, 13, 0.0, '#b03052']
  ];
}

_selRec() {
  const db = this._db();
  return db.find(r => r[0] === this.state.dSel) || null;
}

_dcaSim() {
  const s = this.state, num = (v, d) => { const x = Number(v); return isFinite(x) && x > 0 ? x : d; };
  const rec = this._selRec();
  if (!rec) return this._accSim(Number(s.dInit) || 0, Number(s.dMon) || 0, num(s.dGia, 50),
    Number(s.dTang) || 0, Number(s.dDiv) || 0, Math.min(40, Math.round(num(s.dNam, 10))));
  const listed = Math.max(rec[1], 2006);
  let toY = Math.round(num(s.dTo, 2026)); toY = Math.min(2026, Math.max(listed + 1, toY));
  let fromY = Math.round(num(s.dFrom, 2016)); fromY = Math.min(Math.max(fromY, listed), toY - 1);
  return this._accSimHist(Number(s.dInit) || 0, Number(s.dMon) || 0, rec[0], rec[3], rec[4], num(s.dGia, rec[2]), fromY, toY);
}

_histVals(fmtM) {
  const DB = this._db();
  const NOW = 2026, hY = this.state.hYears || 0, selCode = (this.state.dSel || 'FPT');
  const init = Number(this.state.hInit) || 0, mon = Number(this.state.hMon) || 0;
  const on = k => e => this.setState({ [k]: e.target.value });
  const rows = DB.map(([code, listed, price, cagr, div, lg]) => {
    const maxY = NOW - listed, nam = hY === 0 ? maxY : Math.min(hY, maxY);
    const p0 = price / Math.pow(1 + cagr / 100, nam);
    const r = this._accSim(init, mon, p0, cagr, div, nam);
    const roi = r.contrib > 0 ? r.profit / r.contrib * 100 : 0;
    return { code, listed: String(listed), price: FV.fmt(price, 1), from: 'Năm ' + (NOW - nam) + ' (' + nam + 'n)',
      contrib: fmtM(r.contrib), value: fmtM(r.value), profit: (r.profit >= 0 ? '+' : '') + fmtM(r.profit),
      roi: (roi >= 0 ? '+' : '') + FV.fmt(roi, 0) + '%', _roi: roi, lg,
      sel: () => { location.href = 'Tinh%20Lai%20Suat.dc.html?tool=dca&ma=' + code; },
      pc: r.profit >= 0 ? 'var(--green)' : 'var(--red)',
      pillBg: r.profit >= 0 ? 'rgba(61,220,151,0.12)' : 'rgba(224,69,90,0.12)',
      bg: code === selCode ? 'rgba(76,110,245,0.08)' : 'transparent' };
  }).sort((a, b) => b._roi - a._roi);
  const q = (this.state.hCode || '').trim().toUpperCase();
  const shown = q ? rows.filter(r => r.code.indexOf(q) === 0) : rows;
  return {
    hCode: this.state.hCode, onHCode: e => this.setState({ hCode: e.target.value }),
    hInit: this.state.hInit, hMon: this.state.hMon, onHInit: on('hInit'), onHMon: on('hMon'),
    hInitLb: FV.fmt(init, 0) + ' tr', hMonLb: FV.fmt(mon, 1) + ' tr',
    hChips: [['Từ khi lên sàn', 0], ['3 năm', 3], ['5 năm', 5], ['10 năm', 10], ['15 năm', 15]].map(([lb, v]) => ({
      label: lb, click: () => this.setState({ hYears: v }),
      bg: hY === v ? 'var(--active)' : 'var(--panel2)', color: hY === v ? 'var(--text)' : 'var(--muted)',
      border: hY === v ? 'var(--activeb)' : 'var(--border2)' })),
    histRows: shown
  };
}

_dcaVals(fmtM) {
  const d = this._dca = this._dcaSim();
  const inp = k => this.state[k], on = k => e => this.setState({ [k]: e.target.value });
  const roi = d.contrib > 0 ? d.profit / d.contrib * 100 : 0;
  const rec = this._selRec(), hasMa = !!rec;
  const init = Number(this.state.dInit) || 0, mon = Number(this.state.dMon) || 0;
  const dSign = v => (v >= 0 ? '+' : '') + fmtM(v);
  let mode;
  if (hasMa) {
    const T = this._histTables();
    const sSim = this._rateSim(init, mon, T.sav, d.fromY, d.toY), gSim = this._rateSim(init, mon, T.gold, d.fromY, d.toY);
    d.sArr = sSim.arr; d.gArr = gSim.arr;
    const savEnd = sSim.arr[sSim.arr.length - 1], goldEnd = gSim.arr[gSim.arr.length - 1];
    const listed = Math.max(rec[1], 2006), fromOpts = [], toOpts = [];
    for (let y = listed; y <= 2025; y++) fromOpts.push(y);
    for (let y = d.fromY + 1; y <= 2026; y++) toOpts.push(y);
    const step = Math.max(1, Math.ceil(d.nam / 10));
    mode = {
      dFrom: d.fromY, dTo: d.toY, fromOpts, toOpts,
      onDFrom: e => this.setState({ dFrom: Number(e.target.value) }),
      onDTo: e => this.setState({ dTo: Number(e.target.value) }),
      dcaResultLb: 'KẾT QUẢ ' + d.fromY + ' → ' + d.toY + ' (' + d.nam + ' NĂM)',
      dcaTitleCode: rec[0],
      dSavCardLb: '· lịch sử (TB ' + FV.fmt(sSim.avg, 1) + '%/năm)',
      dGoldCardLb: '· lịch sử (TB ' + FV.fmt(gSim.avg, 1) + '%/năm)',
      dcaSavEnd: fmtM(savEnd), dcaGoldEnd: fmtM(goldEnd),
      dcaSavDiff: dSign(savEnd - d.value), dcaSavDC: savEnd - d.value >= 0 ? 'var(--green)' : 'var(--red)',
      dcaGoldDiff: dSign(goldEnd - d.value), dcaGoldDC: goldEnd - d.value >= 0 ? 'var(--green)' : 'var(--red)',
      dcaRows: d.years.map((yr, i) => ({ yr, i })).filter(x => x.i > 0 && (x.i % step === 0 || x.i === d.nam)).map(x => {
        const p = d.vArr[x.i] - d.cArr[x.i];
        return { y: 'Năm ' + x.yr, c: fmtM(d.cArr[x.i]), dv: fmtM(d.dArr[x.i]), v: fmtM(d.vArr[x.i]),
          p: (p >= 0 ? '+' : '') + fmtM(p), pc: p >= 0 ? 'var(--green)' : 'var(--red)' };
      })
    };
  } else {
    const sav = Number(this.state.dSav) || 0;
    const goldHist = [[10, 244.8], [5, 152.5], [3, 68.2], [1, 15.4]];
    const gh = goldHist.find(([y]) => y <= d.nam) || goldHist[goldHist.length - 1];
    const goldCagr = (Math.pow(1 + gh[1] / 100, 1 / gh[0]) - 1) * 100;
    const auto = this.state.dGoldAuto !== false;
    const gold = auto ? +goldCagr.toFixed(1) : (Number(this.state.dGold) || 0);
    const sSim = this._accSim(init, mon, 100, sav, 0, d.nam), gSim = this._accSim(init, mon, 100, gold, 0, d.nam);
    d.sArr = sSim.vArr; d.gArr = gSim.vArr;
    mode = {
      dTang: inp('dTang'), dDiv: inp('dDiv'), dNam: inp('dNam'),
      onDTang: on('dTang'), onDDiv: on('dDiv'), onDNam: on('dNam'),
      dSav: inp('dSav'), dGold: auto ? String(gold) : inp('dGold'), onDSav: on('dSav'), onDGold: on('dGold'),
      toggleGoldAuto: () => this.setState({ dGoldAuto: !auto, dGold: gold }),
      goldAutoOn: auto, goldInpOp: auto ? '0.6' : '1',
      goldAutoLb: auto ? '● REALTIME' : 'TỰ NHẬP',
      goldAutoC: auto ? '#3ddc97' : 'var(--muted)',
      goldAutoBg: auto ? 'rgba(61,220,151,0.12)' : 'var(--panel2)',
      goldAutoBr: auto ? 'rgba(61,220,151,0.35)' : 'var(--border2)',
      goldAutoNote: auto
        ? 'Theo hiệu suất vàng SJC ' + gh[0] + ' năm gần nhất (+' + FV.fmt(gh[1], 1) + '%) ≈ ' + FV.fmt(goldCagr, 1) + '%/năm — đồng bộ trang Giá Vàng. Bấm nút để tự nhập.'
        : 'Đang tự nhập. Bấm REALTIME để dùng dữ liệu vàng SJC thực tế.',
      dcaResultLb: 'KẾT QUẢ SAU ' + d.nam + ' NĂM',
      dcaTitleCode: '',
      dSavCardLb: sav + '%/năm', dGoldCardLb: gold + '%/năm',
      dcaSavEnd: fmtM(sSim.value), dcaGoldEnd: fmtM(gSim.value),
      dcaSavDiff: dSign(sSim.value - d.value), dcaSavDC: sSim.value - d.value >= 0 ? 'var(--green)' : 'var(--red)',
      dcaGoldDiff: dSign(gSim.value - d.value), dcaGoldDC: gSim.value - d.value >= 0 ? 'var(--green)' : 'var(--red)',
      dcaRows: [1, 3, 5, 7, 10, 15, 20, 25, 30].filter(y => y <= d.nam).map(y => {
        const p = d.vArr[y] - d.cArr[y];
        return { y: 'Năm ' + y, c: fmtM(d.cArr[y]), dv: fmtM(d.dArr[y]), v: fmtM(d.vArr[y]),
          p: (p >= 0 ? '+' : '') + fmtM(p), pc: p >= 0 ? 'var(--green)' : 'var(--red)' };
      })
    };
  }
  return Object.assign({
    isDca: (this.state.tool || 'calc') === 'dca',
    hasMa, noMa: !hasMa, selCode: rec ? rec[0] : '', selPrice: rec ? FV.fmt(rec[2], 1) : '', selLg: rec ? rec[5] : '#4c6ef5',
    dInit: inp('dInit'), dMon: inp('dMon'), dGia: inp('dGia'),
    onDInit: on('dInit'), onDMon: on('dMon'), onDGia: on('dGia'),
    dcaNam: String(d.nam), dcaValue: fmtM(d.value), dcaContrib: fmtM(d.contrib), dcaProfit: fmtM(d.profit),
    dcaRoi: (roi >= 0 ? '+' : '') + FV.fmt(roi, 0) + '%', dcaRoiColor: roi >= 0 ? 'var(--green)' : 'var(--red)',
    dcaDiv: fmtM(d.divTot), dcaShares: FV.fmt(d.shares, 0) + ' cp', dcaPriceEnd: FV.fmt(d.priceEnd, 1) + ' nghìn'
  }, mode);
}
```

## 5. Code — chart ECharts (trong `_sync`)

```js
if (this.state.tool === 'dca' && this._dca) {
  const d = this._dca, P = FV.pal();
  FV.ecFor(this, 'ec-dca', () => ({
    textStyle: { fontFamily: "'Be Vietnam Pro',sans-serif" },
    tooltip: Object.assign(FV.tip(P), { trigger: 'axis', valueFormatter: v => v >= 1000 ? FV.fmt(v / 1000, 2) + ' tỷ' : FV.fmt(v, 0) + ' tr' }),
    grid: { left: 10, right: 16, top: 14, bottom: 24 },
    xAxis: { type: 'category', data: d.years ? d.years.map(String) : d.cArr.map((_, i) => 'Năm ' + i), axisTick: { show: false }, axisLine: { lineStyle: { color: P.grid } }, axisLabel: { color: P.faint, fontSize: 10, interval: d.nam > 12 ? 1 : (d.years ? 0 : Math.ceil(d.nam / 10)) } },
    yAxis: { type: 'value', splitLine: { lineStyle: { color: P.grid } }, axisLabel: { color: P.faint, fontSize: 10, formatter: v => v >= 1000 ? FV.fmt(v / 1000, 1) + ' tỷ' : v + ' tr' } },
    series: [
      { name: 'Vốn gốc', type: 'line', data: d.cArr.map(v => +v.toFixed(1)), showSymbol: false, color: '#4c6ef5', lineStyle: { width: 2.2 } },
      { name: 'Tích sản cổ phiếu', type: 'line', data: d.vArr.map(v => +v.toFixed(1)), showSymbol: false, color: '#3ddc97', lineStyle: { width: 2.6 }, areaStyle: { opacity: 0.10 } },
      { name: 'Gửi tiết kiệm', type: 'line', data: (d.sArr || []).map(v => +v.toFixed(1)), showSymbol: false, color: '#8b93ad', lineStyle: { width: 2, type: 'dashed' } },
      { name: 'Nắm giữ vàng', type: 'line', data: (d.gArr || []).map(v => +v.toFixed(1)), showSymbol: false, color: '#d4a017', lineStyle: { width: 2, type: 'dashed' } }
    ]
  }));
  return;
```

## 6. Template (nhánh DCA đầy đủ, Tailwind classes = CSS)

Đặt trong `<x-dc>` sau khối toolTabs. Style dùng Tailwind arbitrary values + CSS variables từ `dtk-capital.css` (--bg, --panel, --panel2, --border, --border2, --hair, --text, --muted, --faint, --green, --red, --active, --activeb, --upg).

```html
<sc-if value="{{ isDca }}" hint-placeholder-val="{{ false }}">
              <div class="grid [grid-template-columns:0.9fr_1.4fr] gap-[20px] [align-items:start]">
                <div class="flex flex-col gap-[14px]">
                  <div class="[background:var(--panel)] [border:1px_solid_var(--border)] rounded-[14px] overflow-hidden">
                    <div class="[padding:13px_20px] [background:rgba(242,193,78,0.10)] [border-bottom:1px_solid_var(--border2)] flex items-center gap-[9px]">
                      <div class="w-[26px] h-[26px] rounded-[8px] [background:#d4a017] flex items-center justify-center"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v20"></path><path d="M17 7H9.5a2.5 2.5 0 0 0 0 5h5a2.5 2.5 0 0 1 0 5H6"></path></svg></div>
                      <div class="text-[14px] font-extrabold">Kế hoạch tích sản {{ dcaTitleCode }}</div>
                    </div>
                    <div class="[padding:18px_20px] flex flex-col gap-[13px]">
                      <label class="flex flex-col gap-[6px] text-[12px] [color:var(--muted)] font-semibold">Vốn ban đầu (triệu đồng)<input class="[background:var(--panel2)] [border:1px_solid_var(--border2)] rounded-[9px] [padding:10px_13px] [color:var(--text)] [font-family:inherit] text-[14px] [outline:none]" type="number" value="{{ dInit }}" onChange="{{ onDInit }}"></input></label>
                      <label class="flex flex-col gap-[6px] text-[12px] [color:var(--muted)] font-semibold">Góp thêm hàng tháng (triệu đồng)<input class="[background:var(--panel2)] [border:1px_solid_var(--border2)] rounded-[9px] [padding:10px_13px] [color:var(--text)] [font-family:inherit] text-[14px] [outline:none]" type="number" value="{{ dMon }}" onChange="{{ onDMon }}"></input></label>
                      <sc-if value="{{ hasMa }}" hint-placeholder-val="{{ false }}">
                        <div class="flex items-center gap-[11px] [background:rgba(76,110,245,0.08)] [border:1px_solid_var(--activeb)] rounded-[10px] [padding:11px_13px]">
                          <div class="w-[34px] h-[34px] rounded-[8px] flex items-center justify-center text-[11px] font-extrabold [color:#fff] shrink-0" style="background:{{ selLg }}">{{ selCode }}</div>
                          <div class="min-w-0">
                            <div class="text-[14px] font-extrabold">Đang mô phỏng theo {{ selCode }}</div>
                            <div class="text-[10.5px] [color:var(--faint)]">Đã tự điền giá {{ selPrice }} nghìn · mô phỏng theo lịch sử giá và cổ tức {{ selCode }} đã chia từng năm.</div>
                          </div>
                        </div>
                      </sc-if>
                      <label class="flex flex-col gap-[6px] text-[12px] [color:var(--muted)] font-semibold">Giá cổ phiếu hiện tại (nghìn đồng)<input class="[background:var(--panel2)] [border:1px_solid_var(--border2)] rounded-[9px] [padding:10px_13px] [color:var(--text)] [font-family:inherit] text-[14px] [outline:none]" type="number" value="{{ dGia }}" onChange="{{ onDGia }}"></input></label>
                      <sc-if value="{{ hasMa }}" hint-placeholder-val="{{ false }}">
                      <div class="grid [grid-template-columns:1fr_1fr] gap-[10px] [border-top:1px_dashed_var(--border2)] [padding-top:12px]">
                        <label class="flex flex-col gap-[6px] text-[12px] [color:var(--muted)] font-semibold">Từ năm<select class="[background:var(--panel2)] [border:1px_solid_var(--border2)] rounded-[9px] [padding:10px_13px] [color:var(--text)] [font-family:inherit] text-[14px] [outline:none] cursor-pointer" value="{{ dFrom }}" onChange="{{ onDFrom }}"><sc-for list="{{ fromOpts }}" as="o" hint-placeholder-count="3"><option value="{{ o }}">{{ o }}</option></sc-for></select></label>
                        <label class="flex flex-col gap-[6px] text-[12px] [color:var(--muted)] font-semibold">Đến năm<select class="[background:var(--panel2)] [border:1px_solid_var(--border2)] rounded-[9px] [padding:10px_13px] [color:var(--text)] [font-family:inherit] text-[14px] [outline:none] cursor-pointer" value="{{ dTo }}" onChange="{{ onDTo }}"><sc-for list="{{ toOpts }}" as="o" hint-placeholder-count="3"><option value="{{ o }}">{{ o }}</option></sc-for></select></label>
                      </div>
                      <div class="text-[11px] [color:var(--faint)] [line-height:1.6] [background:var(--panel2)] rounded-[9px] [padding:10px_12px]">Mô phỏng theo <b>dữ liệu lịch sử từng năm</b> trong giai đoạn đã chọn: diễn biến giá, cổ tức tiền mặt đã chia (tự động tái đầu tư), lãi suất tiết kiệm và giá vàng.</div>
                      </sc-if>
                      <sc-if value="{{ noMa }}" hint-placeholder-val="{{ true }}">
                      <label class="flex flex-col gap-[6px] text-[12px] [color:var(--muted)] font-semibold">Tăng giá kỳ vọng (%/năm)<input class="[background:var(--panel2)] [border:1px_solid_var(--border2)] rounded-[9px] [padding:10px_13px] [color:var(--text)] [font-family:inherit] text-[14px] [outline:none]" type="number" value="{{ dTang }}" onChange="{{ onDTang }}"></input></label>
                      <label class="flex flex-col gap-[6px] text-[12px] [color:var(--muted)] font-semibold">Cổ tức tiền mặt (%/năm trên thị giá)<input class="[background:var(--panel2)] [border:1px_solid_var(--border2)] rounded-[9px] [padding:10px_13px] [color:var(--text)] [font-family:inherit] text-[14px] [outline:none]" type="number" value="{{ dDiv }}" onChange="{{ onDDiv }}"></input></label>
                      <label class="flex flex-col gap-[6px] text-[12px] [color:var(--muted)] font-semibold">Thời gian tích sản (năm)<input class="[background:var(--panel2)] [border:1px_solid_var(--border2)] rounded-[9px] [padding:10px_13px] [color:var(--text)] [font-family:inherit] text-[14px] [outline:none]" type="number" value="{{ dNam }}" onChange="{{ onDNam }}"></input></label>
                      <div class="grid [grid-template-columns:1fr_1fr] gap-[10px] [border-top:1px_dashed_var(--border2)] [padding-top:12px]">
                        <label class="flex flex-col gap-[6px] text-[12px] [color:var(--muted)] font-semibold">Lãi tiết kiệm (%/năm)<input class="[background:var(--panel2)] [border:1px_solid_var(--border2)] rounded-[9px] [padding:10px_13px] [color:var(--text)] [font-family:inherit] text-[14px] [outline:none]" type="number" value="{{ dSav }}" onChange="{{ onDSav }}"></input></label>
                        <label class="flex flex-col gap-[6px] text-[12px] [color:var(--muted)] font-semibold"><span class="flex items-center justify-between">Tăng giá vàng (%/năm)<span class="text-[10px] font-extrabold [padding:2px_8px] rounded-[999px] cursor-pointer whitespace-nowrap" onClick="{{ toggleGoldAuto }}" style="color:{{ goldAutoC }};background:{{ goldAutoBg }};border:1px solid {{ goldAutoBr }}">{{ goldAutoLb }}</span></span><input class="[background:var(--panel2)] [border:1px_solid_var(--border2)] rounded-[9px] [padding:10px_13px] [color:var(--text)] [font-family:inherit] text-[14px] [outline:none]" type="number" value="{{ dGold }}" onChange="{{ onDGold }}" disabled="{{ goldAutoOn }}" style="opacity:{{ goldInpOp }}"></input><span class="text-[10px] [color:var(--faint)] [line-height:1.5]">{{ goldAutoNote }}</span></label>
                      </div>
                      <div class="text-[11px] [color:var(--faint)] [line-height:1.6] [background:var(--panel2)] rounded-[9px] [padding:10px_12px]">Cổ tức tiền mặt nhận được sẽ <b>tự động tái đầu tư</b> mua thêm cổ phiếu ngay trong tháng đó.</div>
                      </sc-if>
                    </div>
                  </div>
                  <div class="rounded-[14px] [padding:16px_20px] [border:1px_solid_var(--activeb)] [background:var(--upg)]">
                    <div class="text-[11px] font-bold [letter-spacing:0.8px] [color:var(--muted)] [margin-bottom:4px]">{{ dcaResultLb }}</div>
                    <div class="text-[24px] font-extrabold [color:var(--green)]">{{ dcaValue }}</div>
                    <div class="text-[12px] [color:var(--muted)] [margin-top:3px]">trong đó vốn gốc {{ dcaContrib }} · lãi {{ dcaProfit }} <b style="color:{{ dcaRoiColor }}">({{ dcaRoi }})</b></div>
                  </div>
                </div>
                <div class="flex flex-col gap-[14px]">
                  <div class="grid [grid-template-columns:1fr_1fr_1fr_1fr] gap-[12px]">
                    <div class="[background:var(--panel)] [border:1px_solid_var(--border)] rounded-[12px] [padding:13px_15px]"><div class="text-[11px] [color:var(--muted)]">Tổng vốn đã góp</div><div class="text-[16.5px] font-extrabold">{{ dcaContrib }}</div></div>
                    <div class="[background:var(--panel)] [border:1px_solid_var(--border)] rounded-[12px] [padding:13px_15px]"><div class="text-[11px] [color:var(--muted)]">Cổ tức đã tái đầu tư</div><div class="text-[16.5px] font-extrabold [color:#d4a017]">{{ dcaDiv }}</div></div>
                    <div class="[background:var(--panel)] [border:1px_solid_var(--border)] rounded-[12px] [padding:13px_15px]"><div class="text-[11px] [color:var(--muted)]">Số cổ phiếu tích luỹ</div><div class="text-[16.5px] font-extrabold">{{ dcaShares }}</div></div>
                    <div class="[background:var(--panel)] [border:1px_solid_var(--border)] rounded-[12px] [padding:13px_15px]"><div class="text-[11px] [color:var(--muted)]">Giá cổ phiếu cuối kỳ</div><div class="text-[16.5px] font-extrabold">{{ dcaPriceEnd }}</div></div>
                  </div>
                  <div class="[background:var(--panel)] [border:1px_solid_var(--border)] rounded-[14px] [padding:20px]">
                    <div class="flex justify-between items-center [flex-wrap:wrap] gap-[8px] [margin-bottom:4px]">
                      <div class="text-[15px] font-bold">Tăng trưởng tài sản theo năm</div>
                      <div class="flex gap-[14px] text-[11.5px] font-semibold [flex-wrap:wrap]">
                        <div class="flex items-center gap-[6px]"><div class="w-[10px] h-[3px] rounded-[2px] [background:#4c6ef5]"></div>Vốn gốc đã góp</div>
                        <div class="flex items-center gap-[6px]"><div class="w-[10px] h-[3px] rounded-[2px] [background:#3ddc97]"></div>Tích sản cổ phiếu</div>
                        <div class="flex items-center gap-[6px]"><div class="w-[10px] h-[3px] rounded-[2px] [background:#8b93ad]"></div>Gửi tiết kiệm</div>
                        <div class="flex items-center gap-[6px]"><div class="w-[10px] h-[3px] rounded-[2px] [background:#d4a017]"></div>Nắm giữ vàng</div>
                      </div>
                    </div>
                    <div class="text-[11.5px] [color:var(--faint)] [margin-bottom:8px]">Cùng một dòng tiền góp — so sánh tích sản cổ phiếu với gửi tiết kiệm lãi kép và mua vàng nắm giữ.</div>
                    <div id="ec-dca" style="width:100%;height:300px"></div>
                    <div class="grid [grid-template-columns:1fr_1fr_1fr] gap-[12px] [margin-top:14px]">
                      <div class="[background:var(--panel2)] [border:1px_solid_var(--border2)] rounded-[10px] [padding:12px_14px]"><div class="text-[11px] [color:var(--muted)]">Tích sản cổ phiếu</div><div class="text-[17px] font-extrabold [color:#3ddc97]">{{ dcaValue }}</div><div class="text-[10.5px] [color:var(--faint)] [margin-top:2px]">chuẩn so sánh</div></div>
                      <div class="[background:var(--panel2)] [border:1px_solid_var(--border2)] rounded-[10px] [padding:12px_14px]"><div class="text-[11px] [color:var(--muted)]">Gửi tiết kiệm {{ dSavCardLb }}</div><div class="text-[17px] font-extrabold [color:#8b93ad]">{{ dcaSavEnd }}</div><div class="text-[10.5px] font-bold [margin-top:2px]" style="color:{{ dcaSavDC }}">{{ dcaSavDiff }} so với cổ phiếu</div></div>
                      <div class="[background:var(--panel2)] [border:1px_solid_var(--border2)] rounded-[10px] [padding:12px_14px]"><div class="text-[11px] [color:var(--muted)]">Nắm giữ vàng {{ dGoldCardLb }}</div><div class="text-[17px] font-extrabold [color:#d4a017]">{{ dcaGoldEnd }}</div><div class="text-[10.5px] font-bold [margin-top:2px]" style="color:{{ dcaGoldDC }}">{{ dcaGoldDiff }} so với cổ phiếu</div></div>
                    </div>
                  </div>
                  <div class="[background:var(--panel)] [border:1px_solid_var(--border)] rounded-[14px] [padding:20px]">
                    <div class="text-[14px] font-bold [margin-bottom:12px]">Chi tiết theo mốc năm</div>
                    <div class="grid [grid-template-columns:0.6fr_1fr_1fr_1fr_1fr] gap-[0] text-[11px] font-bold [color:var(--faint)] [letter-spacing:0.5px] [padding:0_12px_8px] [border-bottom:1px_solid_var(--border2)]">
                      <div>NĂM</div><div class="text-right">VỐN GỐC</div><div class="text-right">CỔ TỨC TÁI ĐT</div><div class="text-right">GIÁ TRỊ DANH MỤC</div><div class="text-right">LÃI</div>
                    </div>
                    <sc-for list="{{ dcaRows }}" as="dr" hint-placeholder-count="5">
                      <div class="grid [grid-template-columns:0.6fr_1fr_1fr_1fr_1fr] gap-[0] items-center text-[12.5px] [padding:10px_12px] [border-bottom:1px_solid_var(--hair)]">
                        <div class="font-bold">{{ dr.y }}</div>
                        <div class="text-right font-semibold [color:#4c6ef5]">{{ dr.c }}</div>
                        <div class="text-right font-semibold [color:#d4a017]">{{ dr.dv }}</div>
                        <div class="text-right font-semibold [color:#3ddc97]">{{ dr.v }}</div>
                        <div class="text-right font-extrabold" style="color:{{ dr.pc }}">{{ dr.p }}</div>
                      </div>
                    </sc-for>
                    <div class="text-[10.5px] [color:var(--faint)] [margin-top:12px] [line-height:1.6]">Mô phỏng theo tháng: mỗi tháng mua thêm bằng tiền góp + cổ tức nhận được tại thị giá lúc đó (trung bình giá DCA). Kết quả tham khảo, chưa tính thuế cổ tức 5% và phí giao dịch.</div>
                  </div>
                </div>
              </div>
              <div class="[background:var(--panel)] [border:1px_solid_var(--border)] rounded-[14px] [padding:20px]">
                <div class="flex items-center [flex-wrap:wrap] gap-[14px] [margin-bottom:4px]">
                  <div>
                    <div class="text-[15px] font-bold">Nếu bạn đã tích sản trong quá khứ?</div>
                    <div class="text-[11.5px] [color:var(--faint)]">Tổng hợp kết quả tích sản từng mã đến hôm nay — cùng vốn ban đầu {{ hInitLb }} + góp {{ hMonLb }}/tháng, cổ tức tái đầu tư</div>
                  </div>
                  <div class="flex items-center gap-[8px] [margin-left:auto] [flex-wrap:wrap]">
                    <div class="relative flex items-center">
                      <svg class="absolute left-[10px] [color:var(--faint)]" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="8"></circle><path d="M21 21l-4.35-4.35"></path></svg>
                      <input class="w-[150px] [background:var(--panel2)] [border:1px_solid_var(--border2)] rounded-[8px] [padding:7px_10px_7px_30px] [color:var(--text)] [font-family:inherit] text-[13px] font-bold [text-transform:uppercase] [outline:none]" placeholder="Tìm mã (VD: FPT)" value="{{ hCode }}" onChange="{{ onHCode }}"></input>
                    </div>
                    <label class="flex items-center gap-[7px] text-[11.5px] [color:var(--muted)] font-semibold">Vốn đầu<input class="w-[70px] [background:var(--panel2)] [border:1px_solid_var(--border2)] rounded-[8px] [padding:7px_10px] [color:var(--text)] [font-family:inherit] text-[13px] [outline:none]" type="number" value="{{ hInit }}" onChange="{{ onHInit }}"></input></label>
                    <label class="flex items-center gap-[7px] text-[11.5px] [color:var(--muted)] font-semibold">Góp/tháng<input class="w-[60px] [background:var(--panel2)] [border:1px_solid_var(--border2)] rounded-[8px] [padding:7px_10px] [color:var(--text)] [font-family:inherit] text-[13px] [outline:none]" type="number" value="{{ hMon }}" onChange="{{ onHMon }}"></input></label>
                    <div class="flex gap-[6px]">
                      <sc-for list="{{ hChips }}" as="hc" hint-placeholder-count="5">
                        <div class="text-[11.5px] font-bold [padding:7px_13px] rounded-[999px] cursor-pointer whitespace-nowrap" onClick="{{ hc.click }}" style="background:{{ hc.bg }};color:{{ hc.color }};border:1px solid {{ hc.border }}">{{ hc.label }}</div>
                      </sc-for>
                    </div>
                  </div>
                </div>
                <div class="grid [grid-template-columns:0.7fr_0.8fr_0.8fr_0.9fr_1fr_1fr_1fr_0.8fr] gap-[0] text-[11px] font-bold [color:var(--faint)] [letter-spacing:0.5px] [padding:10px_12px_8px] [border-bottom:1px_solid_var(--border2)]">
                  <div>MÃ</div><div>LÊN SÀN</div><div class="text-right">GIÁ HIỆN TẠI</div><div class="text-right">TÍCH SẢN TỪ</div><div class="text-right">TỔNG VỐN GÓP</div><div class="text-right">GIÁ TRỊ HÔM NAY</div><div class="text-right">LÃI</div><div class="text-right">HIỆU SUẤT</div>
                </div>
                <sc-for list="{{ histRows }}" as="hr" hint-placeholder-count="8">
                  <div class="grid [grid-template-columns:0.7fr_0.8fr_0.8fr_0.9fr_1fr_1fr_1fr_0.8fr] gap-[0] items-center text-[12.5px] [padding:10px_12px] [border-bottom:1px_solid_var(--hair)] cursor-pointer" onClick="{{ hr.sel }}" style="background:{{ hr.bg }}">
                    <div class="flex items-center gap-[7px]"><div class="w-[26px] h-[26px] rounded-[7px] flex items-center justify-center text-[9.5px] font-extrabold [color:#fff]" style="background:{{ hr.lg }}">{{ hr.code }}</div><div class="font-extrabold">{{ hr.code }}</div></div>
                    <div class="[color:var(--muted)]">{{ hr.listed }}</div>
                    <div class="text-right font-semibold">{{ hr.price }}</div>
                    <div class="text-right [color:var(--muted)]">{{ hr.from }}</div>
                    <div class="text-right font-semibold [color:#4c6ef5]">{{ hr.contrib }}</div>
                    <div class="text-right font-extrabold [color:#3ddc97]">{{ hr.value }}</div>
                    <div class="text-right font-semibold" style="color:{{ hr.pc }}">{{ hr.profit }}</div>
                    <div class="text-right"><span class="inline-block rounded-[999px] [padding:3px_10px] text-[11.5px] font-extrabold" style="color:{{ hr.pc }};background:{{ hr.pillBg }}">{{ hr.roi }}</span></div>
                  </div>
                </sc-for>
                <div class="text-[10.5px] [color:var(--faint)] [margin-top:12px] [line-height:1.6]">Backtest dựa trên tăng trưởng giá bình quân năm (CAGR) và tỷ suất cổ tức tiền mặt lịch sử của từng mã — dữ liệu minh hoạ, cần nối dữ liệu giá thật khi triển khai. "Từ khi lên sàn" dùng năm niêm yết của mã; các mốc năm bị giới hạn bởi năm lên sàn. Hiệu suất = lãi / tổng vốn góp.</div>
              </div>
            </sc-if>
```

## 7. CSS nền (dtk-capital.css — biến dùng bởi trang)

```css
/* DTK Capital — CSS mà Tailwind không hỗ trợ:
   CSS variables theming (dark/light), body resets, link colors,
   ::placeholder, keyframes, theme-scoped overrides */
body{--chatpanel:#182545;--chatborder:#33477c;--bg:#0a101f;--panel:#101a30;--panel2:#0c1426;--navbg:#0c1326;--border:#1b2946;--border2:#17213b;--hair:#121b32;--text:#e9eefa;--muted:#8b99ba;--faint:#5a6a8f;--active:#1c2a52;--activeb:#2a3c6e;--hover:#141e38;--link:#7ea2ff;--dim:#243254;--green:#3ddc97;--red:#ff6b6b;--upg:linear-gradient(160deg,#141e3d,#101731)}
body.light{--chatpanel:#ffffff;--chatborder:#c9d4ea;--bg:#eef1f7;--panel:#ffffff;--panel2:#f4f6fb;--navbg:#ffffff;--border:#dfe6f0;--border2:#e7ecf4;--hair:#edf0f6;--text:#1a2440;--muted:#5f6c8a;--faint:#8a94ad;--active:#e3e9fb;--activeb:#c3cff2;--hover:#f0f3fa;--link:#3f5edb;--dim:#cdd6e6;--green:#0d9e5e;--red:#d93a3a;--upg:linear-gradient(160deg,#edf1fc,#e2eafc)}
html,body{margin:0;padding:0;background:var(--bg)}
a{color:var(--link);text-decoration:none}
.dtk-skel{background:linear-gradient(90deg,var(--panel2) 25%,var(--active) 50%,var(--panel2) 75%);background-size:200% 100%;animation:dtkshimmer 1.3s ease infinite;border-radius:6px}
@keyframes dtkshimmer{from{background-position:200% 0}to{background-position:-200% 0}}
.dtk-spin{width:16px;height:16px;border:2px solid var(--border2);border-top-color:var(--link);border-radius:50%;animation:dtkspin .7s linear infinite}
@keyframes dtkspin{to{transform:rotate(360deg)}}
a:hover{color:#aac2ff}
*{box-sizing:border-box}
::placeholder{color:var(--faint)}
body.light .dtk-logo{filter:none !important}
@keyframes dtkpulse{0%{box-shadow:0 0 0 0 rgba(61,220,151,0.5)}70%{box-shadow:0 0 0 7px rgba(61,220,151,0)}100%{box-shadow:0 0 0 0 rgba(61,220,151,0)}}

```

## 8. Checklist triển khai

- [x] Phân nhánh URL `ma=` + fallback khi mã không hợp lệ
- [x] Dropdown Từ năm/Đến năm với clamp
- [x] `_accSimHist` neo giá 2026, DRIP theo cổ tức lịch sử
- [x] `_rateSim` tiết kiệm/vàng theo bảng năm
- [x] Chart trục X = năm thật ở chế độ lịch sử
- [ ] Nối dữ liệu giá + cổ tức thật (thay `_stockRet`/`_divYield`)
- [ ] Cân nhắc thêm VN-Index làm đường so sánh
- [ ] Test back/forward giữ state khi điều hướng tab ↔ ma=
