/* DTK Capital — thư viện dùng chung (window.FV)
   Data giả lập + format + điều hướng + ECharts options cho mọi trang. */
(function () {
  const FV = window.FV = {};
  // ---------- format & helpers ----------
  FV.fmt = (v, dp) => v.toLocaleString('en-US', { minimumFractionDigits: dp, maximumFractionDigits: dp });
  FV.sign = (v, dp) => (v >= 0 ? '+' : '') + FV.fmt(v, dp);
  FV.gen = (seedStr, n, vol) => { let seed = 7; for (const c of seedStr) seed = (seed * 31 + c.charCodeAt(0)) % 233280; const out = []; let v = 0.35; for (let i = 0; i < n; i++) { seed = (seed * 9301 + 49297) % 233280; v += (seed / 233280 - 0.44) * vol; v = Math.max(0.06, Math.min(0.94, v)); out.push(v); } return out; };
  FV.chash = c => { let a = 7; for (const x of c) a = (a * 31 + x.charCodeAt(0)) % 997; return a % 110 + 12; };
  FV.nowStr = t => { const d = new Date(t), p = x => String(x).padStart(2, '0'); return p(d.getDate()) + '/' + p(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds()); };
  const G = 'var(--green)', R = 'var(--red)';
  FV.names = { VCB: 'Vietcombank', VHM: 'Vinhomes', FPT: 'FPT Corp', TCB: 'Techcombank', MWG: 'Thế Giới Di Động', HPG: 'Hòa Phát', VIC: 'Vingroup', NVL: 'Novaland', CTG: 'VietinBank', SSI: 'Chứng khoán SSI', VND: 'VNDirect', MBB: 'MB Bank', BID: 'BIDV', GAS: 'PV GAS', VNM: 'Vinamilk', SAB: 'Sabeco', VPB: 'VPBank', PDR: 'Phát Đạt' };
  FV.fullNames = { VCB: 'Ngân hàng TMCP Ngoại thương Việt Nam', VHM: 'CTCP Vinhomes', FPT: 'CTCP FPT', TCB: 'Ngân hàng TMCP Kỹ thương', MWG: 'CTCP Đầu tư Thế Giới Di Động', HPG: 'CTCP Tập đoàn Hòa Phát', VNM: 'CTCP Sữa Việt Nam', GAS: 'Tổng công ty Khí Việt Nam', SSI: 'CTCP Chứng khoán SSI', VND: 'CTCP Chứng khoán VNDirect', MBB: 'Ngân hàng TMCP Quân đội', CTG: 'Ngân hàng TMCP Công thương', BID: 'Ngân hàng TMCP Đầu tư và Phát triển', VPB: 'Ngân hàng TMCP Việt Nam Thịnh Vượng', SAB: 'CTCP Bia - Rượu - NGK Sài Gòn', VIC: 'Tập đoàn Vingroup', NVL: 'CTCP Đầu tư Địa ốc No Va', PDR: 'CTCP Phát triển BĐS Phát Đạt', GVR: 'Tập đoàn Công nghiệp Cao su VN', STB: 'Ngân hàng TMCP Sài Gòn Thương Tín', DIG: 'Tổng CTCP Đầu tư Phát triển Xây dựng', SHB: 'Ngân hàng TMCP Sài Gòn - Hà Nội' };
  const iconMap = { US: { bg: 'var(--active)', fg: 'var(--link)', fs: '9.5px' }, JP: { bg: '#3a1420', fg: '#ff8fa3', fs: '9.5px' }, CN: { bg: '#3a1414', fg: '#ff7b6b', fs: '9.5px' }, EU: { bg: '#14233a', fg: '#4fc3f7', fs: '9.5px' }, B: { bg: '#123047', fg: '#4fc3f7', fs: '11px' }, Au: { bg: '#3a2f10', fg: '#f2c14e', fs: '11px' }, GB: { bg: '#14233a', fg: '#8fa8ff', fs: '9.5px' }, '₿': { bg: '#3a2a10', fg: '#f7931a', fs: '12px' } };
  FV.mkRow = q => { const ii = iconMap[q.ic] || iconMap.US; const p = q.change / (q.value - q.change) * 100; return { ic: q.ic, ibg: ii.bg, ifg: ii.fg, ifs: ii.fs, name: q.name, val: FV.fmt(q.value, q.dp), delta: FV.sign(q.change, q.dp) + ' (' + FV.sign(p, 2) + '%)', dc: q.change >= 0 ? G : R }; };
  FV.mk2 = (icx, nm, val, delta, upb) => { const ii = iconMap[icx] || iconMap.US; return { ic: icx, ibg: ii.bg, ifg: ii.fg, ifs: ii.fs, name: nm, val, delta, dc: upb ? G : R }; };
  // ---------- routes ----------
  FV.routes = {
    'Tổng quan': 'Tong Quan.dc.html', 'Chỉ số': 'Chi So.dc.html', 'Thị trường': 'Chi So.dc.html',
    'Bảng giá thông minh': 'Bang Gia.dc.html', 'Cổ phiếu': 'Bang Gia.dc.html',
    'Danh mục theo dõi': 'Danh Muc.dc.html', 'Danh mục': 'Danh Muc.dc.html', 'Khuyến nghị nổi bật': 'Danh Muc.dc.html',
    'Top cổ phiếu': 'Top Co Phieu.dc.html', 'Siêu biểu đồ': 'Sieu Bieu Do.dc.html', 'Định giá cổ phiếu': 'Dinh Gia.dc.html',
    'Giá Vàng': 'Gia Vang.dc.html', 'Tỷ Giá': 'Ty Gia.dc.html', 'Hàng Hóa': 'Ty Gia.dc.html?loai=Hàng Hóa',
    'Tính lãi suất': 'Tinh Lai Suat.dc.html', 'Mua nhà vs Thuê nhà': 'Tinh Lai Suat.dc.html?tool=bvr', 'Tích sản cổ phiếu': 'Tinh Lai Suat.dc.html?tool=dca', 'Bộ lọc cổ phiếu': 'Bo Loc.dc.html', 'Công cụ': 'Cong Cu.dc.html',
    'Tin tức': 'Tin Tuc.dc.html', 'Ý tưởng đầu tư': 'Tin Tuc.dc.html?tab=Ý tưởng đầu tư',
    'Phân tích báo cáo tài chính': 'Tin Tuc.dc.html?tab=Phân tích báo cáo tài chính',
    'Lịch sự kiện': 'Tin Tuc.dc.html?tab=Lịch sự kiện', 'Báo cáo': 'Tin Tuc.dc.html?tab=Báo cáo',
    'Cài đặt': 'Cai Dat.dc.html', 'Về chúng tôi': 'Ve Chung Toi.dc.html'
  };
  FV.href = label => encodeURI(FV.routes[label] || 'Tong Quan.dc.html');
  FV.stockHref = code => encodeURI('Co Phieu.dc.html?ma=' + code);
  FV.go = label => { location.href = FV.href(label); };
  FV.goStock = code => { location.href = FV.stockHref(code); };
  FV.param = k => new URLSearchParams(location.search).get(k);
  // ---------- theme / auth ----------
  FV.theme = () => localStorage.getItem('dtk-theme') === 'light' ? 'light' : 'dark';
  FV.applyTheme = () => { document.body.classList.toggle('light', FV.theme() === 'light'); };
  FV.toggleTheme = () => { localStorage.setItem('dtk-theme', FV.theme() === 'dark' ? 'light' : 'dark'); FV.applyTheme(); window.dispatchEvent(new Event('fv-theme')); };
  FV.auth = () => localStorage.getItem('dtk-auth');
  FV.setAuth = em => { if (em) localStorage.setItem('dtk-auth', em); else localStorage.removeItem('dtk-auth'); window.dispatchEvent(new Event('fv-auth')); };
  FV.openLogin = () => window.dispatchEvent(new Event('fv-open-login'));
  // ---------- dữ liệu gốc ----------
  FV.baseSnap = () => {
    const S = (seed, val, n) => FV.gen(seed, n, 0.13).map(x => val * (1 + (x - 0.5) * 0.012));
    const Q = a => a.map(([code, price, ref]) => ({ code, price, ref }));
    return {
      time: Date.now(), sentiment: 68,
      indices: [
        { code: 'VN-INDEX', value: 1284.09, prevClose: 1268.41, series: S('vni', 1284.09, 60) },
        { code: 'HNX-INDEX', value: 245.21, prevClose: 242.86, series: S('hnx', 245.21, 60) },
        { code: 'UPCOM-INDEX', value: 94.71, prevClose: 94.13, series: S('upc', 94.71, 60) },
        { code: 'VN30', value: 1324.15, prevClose: 1303.7, series: S('v30', 1324.15, 60) }
      ],
      movers: {
        gain: Q([['FPT', 128.5, 124], ['MWG', 62.3, 60.2], ['GVR', 35.7, 34.6], ['TCB', 23.8, 23.1], ['HPG', 27.15, 26.4]]),
        lose: Q([['VIC', 42.1, 43.7], ['NVL', 13.25, 13.7], ['PDR', 18.4, 18.95], ['VHM', 38.2, 39.25], ['DIG', 21.3, 21.85]]),
        liq: Q([['HPG', 27.15, 26.4], ['SSI', 33.4, 32.8], ['VND', 21.75, 21.4], ['SHB', 11.9, 11.8], ['STB', 30.1, 30.35]])
      },
      world: [
        { ic: 'US', name: 'Dow Jones', value: 39869.38, change: 134.21, dp: 2 },
        { ic: 'US', name: 'S&P 500', value: 5308.15, change: 23.57, dp: 2 },
        { ic: 'US', name: 'Nasdaq', value: 16698.32, change: 126.67, dp: 2 },
        { ic: 'JP', name: 'Nikkei 225', value: 38920.26, change: 198.41, dp: 2 },
        { ic: 'CN', name: 'Shanghai', value: 3156.81, change: 23.67, dp: 2 }
      ],
      fx: [
        { ic: 'US', name: 'USD/VND', value: 24250, change: -20, dp: 0 },
        { ic: 'B', name: 'Dầu Brent', value: 82.45, change: 0.65, dp: 2 },
        { ic: 'Au', name: 'Vàng (USD/oz)', value: 2384.5, change: 15.3, dp: 2 },
        { ic: '₿', name: 'Bitcoin (USD)', value: 66245.3, change: 1245.2, dp: 2 },
        { ic: 'EU', name: 'EUR/VND', value: 26350, change: -15, dp: 0 }
      ],
      heatmap: [
        { code: 'VCB', pct: 1.2 }, { code: 'VHM', pct: -2.67 }, { code: 'FPT', pct: 3.63 }, { code: 'TCB', pct: 3.03 }, { code: 'MWG', pct: 3.49 }, { code: 'HPG', pct: 2.84 }, { code: 'VIC', pct: -3.66 }, { code: 'NVL', pct: -3.28 }, { code: 'CTG', pct: 1.5 }, { code: 'SSI', pct: 1.83 }, { code: 'VND', pct: 6.85 }, { code: 'MBB', pct: 0.9 }, { code: 'BID', pct: 0.8 }, { code: 'GAS', pct: 0.3 }, { code: 'VNM', pct: -0.2 }, { code: 'SAB', pct: -0.9 }, { code: 'VPB', pct: -0.5 }, { code: 'PDR', pct: -6.85 }
      ],
      flow: FV.gen('flow1D', 60, 0.2).map(v => v * 1.4 - 0.42),
      portfolio: { total: 1285680000, pct: 2.35 }
    };
  };
  // ---------- vòng đời trang ----------
  // FV.boot(comp): theme + feed realtime + lắng nghe sự kiện chung. Gọi trong componentDidMount.
  FV.boot = (comp, opts) => {
    opts = opts || {};
    FV.applyTheme();
    comp._fvL = [];
    const on = (ev, fn) => { window.addEventListener(ev, fn); comp._fvL.push([ev, fn]); };
    on('fv-theme', () => comp.forceUpdate());
    on('fv-auth', () => comp.forceUpdate());
    on('resize', () => { for (const k in (comp._ec || {})) comp._ec[k].resize(); });
    if (opts.feed !== false) {
      import('./data-feed.js').then(m => {
        comp._fvFeed = new m.DataFeed({ base: FV.baseSnap(), interval: opts.tickMs || 2000 });
        window.dtkFeed = comp._fvFeed; // điểm nối dữ liệu thật: dtkFeed.connect(url) hoặc dtkFeed.push({...})
        comp._fvFeed.onTick(snap => {
          const flash = {};
          if (comp._fvPrev) for (const ix of snap.indices) { const p = comp._fvPrev[ix.code]; if (p !== undefined && p !== ix.value) flash[ix.code] = ix.value > p ? 'up' : 'down'; }
          comp._fvPrev = Object.fromEntries(snap.indices.map(ix => [ix.code, ix.value]));
          comp.setState({ live: Object.assign({}, snap), flash });
          clearTimeout(comp._fvFt);
          comp._fvFt = setTimeout(() => comp.setState({ flash: {} }), 800);
        });
        comp._fvFeed.start();
      });
    }
    comp.forceUpdate();
  };
  FV.unboot = comp => {
    if (comp._fvFeed) comp._fvFeed.stop();
    clearTimeout(comp._fvFt); clearTimeout(comp._ecS);
    (comp._fvL || []).forEach(([ev, fn]) => window.removeEventListener(ev, fn));
    for (const k in (comp._ec || {})) comp._ec[k].dispose();
    comp._ec = {};
  };
  FV.snap = comp => comp.state.live || comp._fvBase || (comp._fvBase = FV.baseSnap());
  // Lịch đồng bộ chart sau mỗi render (gọi cuối renderVals; trang tự định nghĩa _sync())
  FV.sched = comp => { if (typeof window === 'undefined') return; clearTimeout(comp._ecS); comp._ecS = setTimeout(() => { if (window.echarts && comp._sync) { try { comp._sync(); } catch (e) { console.warn('FV sync', e); } } else { FV.sched(comp); } }, 60); };
  // ---------- ECharts ----------
  FV.pal = () => FV.theme() === 'light'
    ? { txt: '#5f6c8a', faint: '#8a94ad', grid: '#dfe6f0', green: '#0d9e5e', red: '#d93a3a', strong: '#1a2440', panel: '#ffffff' }
    : { txt: '#8b99ba', faint: '#5a6a8f', grid: '#17213b', green: '#3ddc97', red: '#ff6b6b', strong: '#e9eefa', panel: '#101a30' };
  FV.tip = P => ({ trigger: 'axis', backgroundColor: P.panel, borderColor: P.grid, textStyle: { color: P.strong, fontSize: 11, fontFamily: "'Be Vietnam Pro',sans-serif" } });
  FV.catAxis = (n, labels, P, extra) => Object.assign({
    type: 'category', data: Array.from({ length: n }, (_, i) => i),
    axisTick: { show: false }, axisLine: { lineStyle: { color: P.grid } },
    axisLabel: { color: P.faint, fontSize: 10.5, interval: Math.max(1, Math.round((n - 1) / (labels.length - 1)) - 1), formatter: v => labels[Math.round((+v) / (n - 1) * (labels.length - 1))] }
  }, extra || {});
  FV.ecFor = (comp, id, mk) => {
    const el = document.getElementById(id);
    comp._ec = comp._ec || {};
    let c = comp._ec[id];
    if (!el) { if (c) { c.dispose(); delete comp._ec[id]; } return; }
    if (c && c.getDom() !== el) { c.dispose(); c = null; }
    if (!c) { c = echarts.init(el); comp._ec[id] = c; }
    try { c.setOption(mk(), true); c.resize(); } catch (e) { console.warn('echarts option failed: ' + id, e); }
  };
  FV.optMain = (cd, P, withVol) => {
    const s = cd.series, n = s.length, col = cd.chartColor;
    const tl = ['09:00', '10:00', '11:00', '13:00', '14:00', '15:00'];
    const ctype = withVol ? cd.ctype : 'line';
    const yA = { type: 'value', min: v => v.min - (v.max - v.min) * 0.1, max: v => v.max + (v.max - v.min) * 0.1, splitLine: { lineStyle: { color: P.grid, type: [4, 5] } }, axisLabel: { color: P.faint, fontSize: 10.5, formatter: v => FV.fmt(v, v >= 1000 ? 0 : 2) } };
    let mainSeries, nx = n;
    if (ctype === 'candle') {
      const nc = 40, bkt = Math.max(2, Math.floor(n / nc)), data = [];
      for (let i = 0; i < nc; i++) { const seg = s.slice(i * bkt, Math.min(n, (i + 1) * bkt + 1)); if (seg.length < 2) break; data.push([seg[0], seg[seg.length - 1], Math.min.apply(null, seg), Math.max.apply(null, seg)]); }
      nx = data.length;
      mainSeries = { type: 'candlestick', data, itemStyle: { color: P.green, color0: P.red, borderColor: P.green, borderColor0: P.red } };
    } else if (ctype === 'bar') {
      mainSeries = { type: 'bar', barWidth: '62%', data: s.map((v, i) => ({ value: v, itemStyle: { color: v >= (i ? s[i - 1] : v) ? P.green : P.red, opacity: 0.85 } })) };
    } else {
      mainSeries = { type: 'line', data: s, symbol: 'none', lineStyle: { color: col, width: 2 }, areaStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: col + '4D' }, { offset: 1, color: col + '00' }] } } };
    }
    const base = { textStyle: { fontFamily: "'Be Vietnam Pro',sans-serif" }, tooltip: FV.tip(P) };
    if (!withVol) return Object.assign(base, { grid: { left: 54, right: 10, top: 10, bottom: 22 }, xAxis: FV.catAxis(nx, tl, P), yAxis: yA, series: [mainSeries] });
    const vol = FV.gen('vol' + cd.tab + cd.range, 56, 0.4);
    return Object.assign(base, {
      grid: [{ left: 54, right: 8, top: 8, height: '56%' }, { left: 54, right: 8, top: '72%', height: '18%' }],
      xAxis: [Object.assign(FV.catAxis(nx, tl, P), { gridIndex: 0, axisLabel: { show: false } }), Object.assign(FV.catAxis(vol.length, tl, P), { gridIndex: 1 })],
      yAxis: [Object.assign({ gridIndex: 0 }, yA), { gridIndex: 1, type: 'value', show: false }],
      series: [Object.assign({ xAxisIndex: 0, yAxisIndex: 0 }, mainSeries),
        { type: 'bar', xAxisIndex: 1, yAxisIndex: 1, barWidth: '60%', data: vol.map(v => ({ value: +v.toFixed(3), itemStyle: { color: v > 0.5 ? P.green : P.red, opacity: 0.55 } })) }]
    });
  };
  FV.optFlow = (flow, P) => ({
    textStyle: { fontFamily: "'Be Vietnam Pro',sans-serif" }, tooltip: FV.tip(P),
    grid: { left: 4, right: 4, top: 6, bottom: 18 },
    xAxis: FV.catAxis(flow.length, ['9h', '10h', '11h', '13h', '14h', '15h'], P, { boundaryGap: false }),
    yAxis: { type: 'value', show: false },
    series: [
      { type: 'line', data: flow.map(v => +(Math.max(v, 0) * 100).toFixed(1)), symbol: 'none', lineStyle: { width: 1, color: P.green }, areaStyle: { opacity: 0.75, color: P.green } },
      { type: 'line', data: flow.map(v => +(Math.min(v, 0) * 100).toFixed(1)), symbol: 'none', lineStyle: { width: 1, color: P.red }, areaStyle: { opacity: 0.8, color: P.red } }
    ]
  });
  FV.optGauge = (sv, P) => ({ series: [{ type: 'gauge', startAngle: 180, endAngle: 0, min: 0, max: 100, center: ['50%', '90%'], radius: '155%',
    axisLine: { lineStyle: { width: 13, color: [[0.2, '#ff6b6b'], [0.35, '#f97316'], [0.55, '#f2c14e'], [0.75, '#84cc16'], [1, '#3ddc97']] } },
    pointer: { length: '58%', width: 4, itemStyle: { color: P.strong } }, anchor: { show: true, size: 9, itemStyle: { color: P.strong } },
    axisTick: { show: false }, splitLine: { show: false }, axisLabel: { show: false }, detail: { show: false }, data: [{ value: sv }] }] });
  FV.optImpact = (hsort, P) => {
    const items = hsort.slice(0, 7).concat(hsort.slice(-5).reverse());
    return { textStyle: { fontFamily: "'Be Vietnam Pro',sans-serif" }, tooltip: FV.tip(P),
      grid: { left: 4, right: 4, top: 8, bottom: 16 },
      xAxis: { type: 'category', data: items.map(x => x.code), axisTick: { show: false }, axisLine: { lineStyle: { color: P.grid } }, axisLabel: { color: P.txt, fontSize: 8.5, interval: 0 } },
      yAxis: { type: 'value', show: false },
      series: [{ type: 'bar', barWidth: '62%', data: items.map(x => ({ value: +(x.pct * 0.25).toFixed(2), itemStyle: { color: x.pct >= 0 ? P.green : P.red, borderRadius: x.pct >= 0 ? [2, 2, 0, 0] : [0, 0, 2, 2] } })) }] };
  };
  FV.heatColor = p => p >= 6.5 ? '#8b2fd6' : p >= 2.5 ? '#0da95f' : p >= 1 ? '#1b7a4b' : p > 0.05 ? '#235c40' : p >= -0.05 ? '#3d4a6b' : p > -1 ? '#5c2b35' : p > -2.5 ? '#c23a3a' : p > -6.5 ? '#e23c3c' : '#0e7fc9';
  FV.optHeat = (heat, P) => {
    const spans = { VCB: 4, VHM: 4, FPT: 4, HPG: 2, PDR: 2 };
    return { series: [{ type: 'treemap', roam: false, nodeClick: false, breadcrumb: { show: false }, left: 0, top: 0, right: 0, bottom: 0,
      itemStyle: { borderColor: P.panel, borderWidth: 2, gapWidth: 2 },
      label: { fontFamily: "'Be Vietnam Pro',sans-serif", fontWeight: 800, fontSize: 12, lineHeight: 16, formatter: p => p.data.name + '\n' + p.data.lbl },
      data: heat.map(h => ({ name: h.code, lbl: (h.pct >= 0 ? '+' : '') + h.pct.toFixed(2) + '%', value: (spans[h.code] || 1) * 6 + Math.abs(h.pct), itemStyle: { color: FV.heatColor(h.pct) } })) }] };
  };
  FV.optSuper = (sr, P) => {
    if (!sr) return {};
    const raw = sr.raw, eF = sr.eF, eS = sr.eS, n = raw.length;
    const xl = ['Tháng 4', 'Tháng 5', 'Tháng 6', 'Tháng 7', 'Tháng 8/2026'];
    const marks = [];
    for (let i = 2; i < n; i++) {
      const a = eF[i - 1] - eS[i - 1], b = eF[i] - eS[i];
      if (a <= 0 && b > 0) marks.push({ coord: [i, raw[i].l * 0.995], value: 'B', itemStyle: { color: '#0da95f' } });
      else if (a >= 0 && b < 0) marks.push({ coord: [i, raw[i].h * 1.005], value: 'S', itemStyle: { color: '#e23c3c' } });
    }
    return { textStyle: { fontFamily: "'Be Vietnam Pro',sans-serif" }, tooltip: FV.tip(P),
      grid: [{ left: 8, right: 58, top: 10, height: '64%' }, { left: 8, right: 58, top: '80%', height: '14%' }],
      xAxis: [Object.assign(FV.catAxis(n, xl, P), { gridIndex: 0, axisLabel: { show: false } }), Object.assign(FV.catAxis(n, xl, P), { gridIndex: 1 })],
      yAxis: [{ gridIndex: 0, scale: true, position: 'right', splitLine: { lineStyle: { color: P.grid, type: [4, 5] } }, axisLabel: { color: P.faint, fontSize: 10.5, formatter: v => FV.fmt(v * 1000, 0) } }, { gridIndex: 1, type: 'value', show: false }],
      series: [
        { type: 'candlestick', xAxisIndex: 0, yAxisIndex: 0, data: raw.map(q => [q.o, q.c, q.l, q.h]), itemStyle: { color: '#0da95f', color0: '#e23c3c', borderColor: '#0da95f', borderColor0: '#e23c3c' },
          markPoint: { symbol: 'rect', symbolSize: 16, label: { show: true, color: '#ffffff', fontWeight: 800, fontSize: 11, formatter: p => p.value }, data: marks } },
        { type: 'line', xAxisIndex: 0, yAxisIndex: 0, data: eF.map(v => +v.toFixed(3)), symbol: 'none', lineStyle: { color: '#f97316', width: 2 } },
        { type: 'line', xAxisIndex: 0, yAxisIndex: 0, data: eS.map(v => +v.toFixed(3)), symbol: 'none', lineStyle: { color: '#ff8fa3', width: 1.5, type: [5, 4] } },
        { type: 'bar', xAxisIndex: 1, yAxisIndex: 1, barWidth: '55%', data: raw.map(q => ({ value: +q.vv.toFixed(3), itemStyle: { color: q.c >= q.o ? 'rgba(13,169,95,0.55)' : 'rgba(226,60,60,0.55)' } })) }
      ] };
  };
  FV.optGold = (g, P) => {
    if (!g) return {};
    const cols = ['#4c6ef5', '#f2a33c', '#0da95f', '#ff6b6b'], n = g.cs[0].length;
    return { textStyle: { fontFamily: "'Be Vietnam Pro',sans-serif" }, tooltip: FV.tip(P),
      grid: { left: 8, right: 56, top: 12, bottom: 24 },
      xAxis: FV.catAxis(n, g.xs, P, { boundaryGap: false }),
      yAxis: { type: 'value', scale: true, position: 'right', splitLine: { lineStyle: { color: P.grid, type: [4, 5] } }, axisLabel: { color: P.faint, fontSize: 10.5, formatter: v => g.pct ? FV.fmt(v, 1) + '%' : FV.fmt(v, 0) + 'Tr' } },
      series: g.cs.map((sr, i) => ({ type: 'line', data: sr.map(v => +v.toFixed(3)), symbol: 'none', lineStyle: { color: cols[i], width: i === 0 ? 2 : 1.6 } })) };
  };
  // ---------- vals dùng chung cho trang ----------
  // Biểu đồ chính (Tổng quan / Chỉ số): tab index + range + loại chart
  FV.mainVals = (comp, snap) => {
    const tab = comp.state.tab || 'VN-INDEX', range = comp.state.range || '1D', ctype = comp.state.chartType || 'line';
    const idx = snap.indices.find(ix => ix.code === tab) || snap.indices[0];
    const series = range === '1D' ? idx.series : FV.gen(tab + range, 80, 0.13).map(v => idx.value * (1 + (v - 0.5) * 0.08));
    const chg = idx.value - idx.prevClose, chgPct = chg / idx.prevClose * 100, up = chg >= 0;
    const chartColor = up ? '#3ddc97' : '#ff6b6b';
    comp._cd = Object.assign(comp._cd || {}, { series, ctype, chartColor, tab, range });
    return {
      bigVal: FV.fmt(idx.value, 2), bigDelta: FV.sign(chg, 2) + ' (' + FV.sign(chgPct, 2) + '%)', bigColor: up ? G : R,
      chartTabs: ['VN-INDEX', 'HNX-INDEX', 'UPCOM-INDEX'].map(l => ({ label: l, click: () => comp.setState({ tab: l }), bg: l === tab ? 'var(--active)' : 'transparent', color: l === tab ? 'var(--text)' : 'var(--muted)', border: l === tab ? 'var(--activeb)' : 'transparent' })),
      ranges: ['1D', '1W', '1M', '3M', '1Y', '5Y'].map(l => ({ label: l, click: () => comp.setState({ range: l }), bg: l === range ? '#4c6ef5' : 'transparent', color: l === range ? '#ffffff' : 'var(--muted)' })),
      ctypeTabs: [['line', 'Đường', 'M3 17l5-6 4 4 6-8 3 3'], ['bar', 'Cột', 'M5 20V10 M12 20V4 M19 20v-8'], ['candle', 'Nến', 'M8 6v12 M6 8h4v8H6z M16 4v16 M14 7h4v8h-4z']].map(([id2, tip, d3]) => ({ tip, d: d3, click: () => comp.setState({ chartType: id2 }), bg: ctype === id2 ? 'var(--active)' : 'transparent', color: ctype === id2 ? 'var(--link)' : 'var(--muted)' }))
    };
  };
  FV.idxCards = (snap, flash) => snap.indices.map(ix => {
    const c = ix.value - ix.prevClose, p = c / ix.prevClose * 100, u = c >= 0;
    const sp = ix.series.slice(-16);
    const l = Math.min.apply(null, sp), pd = (Math.max.apply(null, sp) - l) || 1;
    return {
      code: ix.code, val: FV.fmt(ix.value, 2), delta: FV.sign(c, 2) + ' (' + FV.sign(p, 2) + '%)',
      dc: u ? G : R, sc: u ? '#3ddc97' : '#ff6b6b',
      pts: sp.map((v, i) => (i * 110 / (sp.length - 1)).toFixed(1) + ',' + (33 - (v - l) / pd * 30).toFixed(1)).join(' '),
      bg: (flash || {})[ix.code] === 'up' ? 'color-mix(in srgb, #3ddc97 10%, var(--panel))' : (flash || {})[ix.code] === 'down' ? 'color-mix(in srgb, #ff6b6b 10%, var(--panel))' : 'var(--panel)'
    };
  });
  FV.senVals = snap => { const sv = Math.round(snap.sentiment); return { sv, senVal: String(sv), senLabel: sv < 40 ? 'Bi quan' : sv < 60 ? 'Trung lập' : 'Lạc quan', senColor: sv < 40 ? R : sv < 60 ? '#f2c14e' : G }; };
  FV.moverData = snap => {
    const mkMv = list => list.map(q => { const c = q.price - q.ref, p = c / q.ref * 100; return { code: q.code, price: FV.fmt(q.price, 2), chg: FV.sign(c, 2), pct: FV.sign(p, 2) + '%', c: c >= 0 ? G : R, _p: p, go: () => FV.goStock(q.code) }; });
    return { 'Tăng mạnh': mkMv(snap.movers.gain).sort((a, b) => b._p - a._p), 'Giảm mạnh': mkMv(snap.movers.lose).sort((a, b) => a._p - b._p), 'Thanh khoản cao': mkMv(snap.movers.liq) };
  };
  FV.stockRows = snap => snap.heatmap.map(hm => {
    const base = FV.chash(hm.code), price = base * (1 + hm.pct / 100);
    return { code: hm.code, name: FV.names[hm.code] || hm.code, price: FV.fmt(price, 2), chg: FV.sign(price - base, 2), pct: FV.sign(hm.pct, 2) + '%', vol: FV.fmt(((base * 37) % 20 + 3) * 100000, 0), c: hm.pct >= 0 ? G : R, go: () => FV.goStock(hm.code) };
  });
  FV.fxRows = (snap, kind) => kind === 'Hàng Hóa'
    ? [FV.mkRow(snap.fx[1]), FV.mkRow(snap.fx[2]), FV.mkRow(snap.fx[3]), FV.mk2('US', 'Khí tự nhiên (USD/MMBtu)', '2.85', '+0.04 (+1.42%)', true)]
    : [FV.mkRow(snap.fx[0]), FV.mkRow(snap.fx[4]), FV.mk2('JP', 'JPY/VND', '164.20', '+0.30 (+0.18%)', true), FV.mk2('GB', 'GBP/VND', '30,850', '-45 (-0.15%)', false)];
  // Siêu biểu đồ / trang cổ phiếu: dữ liệu nến + EMA
  FV.superData = (sym, snap) => {
    let seed = 5; for (const ch of sym) seed = (seed * 31 + ch.charCodeAt(0)) % 233280;
    const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280 - 0.5; };
    const NB = 90; let pr = FV.chash(sym); const raw = [];
    for (let i = 0; i < NB; i++) {
      const o = pr, drift = Math.sin(i / 11 + seed % 7) * 0.9;
      const cl = Math.max(5, o * (1 + (rnd() * 2.6 + drift * 0.4) / 100));
      const hh = Math.max(o, cl) * (1 + Math.abs(rnd()) * 0.014), ll = Math.min(o, cl) * (1 - Math.abs(rnd()) * 0.014);
      raw.push({ o, c: cl, h: hh, l: ll, vv: Math.abs(cl - o) / o * 25 + Math.abs(rnd()) * 1.2 });
      pr = cl;
    }
    const vn0 = snap.indices[0], lastCd = raw[NB - 1];
    lastCd.c = lastCd.c * (1 + (vn0.value / vn0.prevClose - 1) * 0.5);
    lastCd.h = Math.max(lastCd.h, lastCd.c); lastCd.l = Math.min(lastCd.l, lastCd.c);
    const ema = k => { const out = []; let e = raw[0].c; for (const q of raw) { e = q.c * (2 / (k + 1)) + e * (1 - 2 / (k + 1)); out.push(e); } return out; };
    const eF = ema(10), eS = ema(20);
    const K = v => FV.fmt(v * 1000, 0);
    const lc = raw[NB - 1], dl = (lc.c - lc.o) * 1000, dpc = (lc.c / lc.o - 1) * 100;
    const cost = raw[NB - 9].c, prof = (lc.c / cost - 1) * 100;
    return {
      raw, eF, eS,
      sOhlc: { name: sym + ' · 1D · HOSE', o: K(lc.o), h: K(lc.h), l: K(lc.l), c: K(lc.c), d: FV.sign(dl, 0) + ' (' + FV.sign(dpc, 2) + '%)', dc: dl >= 0 ? G : R },
      sCard: { sym, price: K(lc.c), profit: FV.sign(prof, 2) + '%', pc: prof >= 0 ? G : R, cost: K(cost), ema20: K(eS[NB - 1]), sell: K(eS[NB - 1] * 0.955), t1: K(lc.c * 1.14), t2: K(lc.c * 1.33), t3: K(lc.c * 1.71), state: prof >= 0 ? 'Nắm Giữ' : 'Quan Sát', rec: prof >= 0 ? 'NẮM GIỮ / CANH MUA' : 'CHỜ TÍN HIỆU MUA' }
    };
  };
  FV.superVals = (comp, snap, sym) => {
    const sd = FV.superData(sym, snap);
    comp._cd = Object.assign(comp._cd || {}, { superRaw: sd });
    const o = sd.sOhlc, c = sd.sCard;
    return {
      superTabs: ['FPT', 'HPG', 'VCB', 'MWG', 'SSI'].map(s2 => ({ label: s2, click: () => comp.setState({ superStock: s2 }), bg: s2 === sym ? 'var(--active)' : 'transparent', color: s2 === sym ? 'var(--text)' : 'var(--muted)', border: s2 === sym ? 'var(--activeb)' : 'transparent' })),
      sName: o.name, sO: o.o, sH: o.h, sL: o.l, sC: o.c, sD: o.d, sDc: o.dc,
      scSym: c.sym, scPrice: c.price, scProfit: c.profit, scPc: c.pc, scCost: c.cost, scEma: c.ema20, scSell: c.sell, scT1: c.t1, scT2: c.t2, scT3: c.t3, scState: c.state, scRec: c.rec
    };
  };
  // Chi tiết cổ phiếu
  FV.stockVals = (comp, snap, sym) => {
    const h4 = m => { let a = 9; for (const x of sym + m) a = (a * 47 + x.charCodeAt(0)) % 99991; return a; };
    const hm = snap.heatmap.find(x => x.code === sym);
    const vnr = (snap.indices[0].value / snap.indices[0].prevClose - 1) * 100;
    const pct = hm ? hm.pct : ((h4('p') % 500) / 100 - 2.5) + vnr * 0.4;
    const base = FV.chash(sym) * 1000;
    const price = base * (1 + pct / 100), chg = price - base;
    const K0 = v => FV.fmt(Math.round(v / 100) * 100, 0);
    const up = chg >= 0, c = up ? G : R;
    const shares = (h4('sh') % 4000 + 500) * 1000000;
    const eps = Math.round(h4('e') % 6000 + 1200);
    const bv = Math.round(price / ((h4('pb') % 300) / 100 + 1.2));
    const d2x = x => String(x).padStart(2, '0');
    const now = new Date(snap.time);
    const matched = [];
    for (let i = 0; i < 14; i++) {
      const tm = new Date(now.getTime() - i * 13000 - (h4('t' + i) % 9000));
      const mp = price + ((h4('mp' + i) % 5) - 2) * base * 0.001;
      const mb = h4('mb' + i) % 3 !== 0;
      matched.push({ time: d2x(tm.getHours()) + ':' + d2x(tm.getMinutes()) + ':' + d2x(tm.getSeconds()), kl: FV.fmt((h4('k' + i) % 90 + 1) * 100, 0), gia: K0(mp), pc: FV.sign((mp / base - 1) * 100, 2), mb: mb ? 'Mua' : 'Bán', mbc: mb ? G : R });
    }
    const step = base * 0.001;
    const ob = i2 => ({ bk: FV.fmt((h4('bk' + i2) % 240 + 10) * 100, 0), bg: K0(price - step * i2), sg: K0(price + step * i2), sk: FV.fmt((h4('sk' + i2) % 240 + 10) * 100, 0) });
    const rating = Math.min(96, Math.max(20, 55 + pct * 6 + (h4('r') % 20)));
    const fin = [['% 7D', (h4('f7') % 400) / 100 - 2 + vnr * 0.3], ['% 1M', (h4('f1') % 900) / 100 - 4.5], ['% YTD', (h4('fy') % 2400) / 100 - 8], ['% 1Y', (h4('fz') % 4000) / 100 - 12]].map(([lb, v]) => ({ lb, v: FV.sign(v, 2) + '%', c: v >= 0 ? G : R }));
    return {
      stSym: sym, stEx: '(HOSE) · VN-Index · VN30', stName: FV.fullNames[sym] || ('CTCP ' + sym),
      stDesc: (FV.fullNames[sym] || sym) + ' là một trong những doanh nghiệp niêm yết hàng đầu trong ngành, hoạt động chính trong lĩnh vực sản xuất – kinh doanh cốt lõi với vị thế thị phần lớn và nền tảng tài chính ổn định.',
      stPrice: K0(price), stChg: (up ? '+' : '') + FV.fmt(Math.round(chg / 100) * 100, 0), stPct: FV.sign(pct, 2) + '%', stC: c, stChipBg: up ? 'rgba(61,220,151,0.12)' : 'rgba(255,107,107,0.14)',
      stLow: K0(Math.min(price, base * 0.985)), stHigh: K0(Math.max(price, base * 1.02)),
      stCap: FV.fmt(price * shares / 1e12, 1) + 'T', stPe: FV.fmt(price / eps, 2), stEps: FV.fmt(eps, 0),
      stVol: FV.fmt((h4('v') % 2600 + 300) * 1000, 0), stPb: FV.fmt(price / bv, 2), stBv: FV.fmt(bv, 0),
      stEv: FV.fmt((h4('ev') % 900) / 100 + 3, 1), stShares: FV.fmt(shares, 0),
      stRate: rating >= 70 ? 'Rất tốt' : rating >= 45 ? 'Ổn định' : 'Trung bình', stRisk: rating >= 60 ? 'Thấp' : 'Trung bình', stVal: rating >= 55 ? 'Đủ biên an toàn' : 'Định giá cao',
      stRating: Math.round(rating), stRatC: rating >= 70 ? '#3ddc97' : rating >= 45 ? '#f2c14e' : '#ff6b6b', stRatDeg: Math.round(rating * 3.6) + 'deg',
      stMatched: matched, stObs: [ob(1), ob(2), ob(3)],
      stFin: fin, stBeta: FV.fmt((h4('b') % 130) / 100 + 0.3, 2), stAvgVol: FV.fmt((h4('av') % 4500 + 800) * 1000, 0),
      stFbuy: FV.fmt((h4('fb') % 900 + 100) * 1000, 0), stFsell: FV.fmt((h4('fs') % 900 + 100) * 1000, 0),
      stFnet: FV.sign(((h4('fb') % 900) - (h4('fs') % 900)) * 1000, 0), stFnetC: (h4('fb') % 900) >= (h4('fs') % 900) ? G : R,
      stTabs: ['Tổng quan', 'Tin tức & Sự kiện', 'Phân tích 360', 'So sánh', 'Số liệu tài chính', 'Tài liệu báo cáo', 'Hồ sơ doanh nghiệp', 'Lịch sử giá'].map((lb, i3) => ({ lb, bg: i3 === 0 ? '#4c6ef5' : 'transparent', color: i3 === 0 ? '#ffffff' : 'var(--muted)' }))
    };
  };
  // Định giá
  FV.dgiaVals = (comp, snap) => {
    const cur = comp.state.dgTab || 'Bị định giá thấp nhất';
    const tabs = ['Bị định giá thấp nhất', 'Bị định giá cao nhất', 'Mức đỉnh 52 tuần', 'Mức đáy 52 tuần', 'H.động mạnh nhất', 'Mã mạnh nhất', 'Mã yếu nhất'];
    const dgTabs = tabs.map(tb => ({ label: tb, click: () => comp.setState({ dgTab: tb }), color: tb === cur ? 'var(--link)' : 'var(--muted)', bb: tb === cur ? 'var(--link)' : 'transparent', fw: tb === cur ? '700' : '500' }));
    const codes = ['FPT', 'VCB', 'HPG', 'MWG', 'TCB', 'SSI', 'GAS', 'VNM', 'CTG', 'MBB', 'VND', 'BID', 'VPB', 'SAB', 'GVR', 'STB', 'PNJ', 'DGC', 'VHM', 'PDR'];
    const h3 = (c2, m) => { let a = 5; for (const x of c2 + m) a = (a * 43 + x.charCodeAt(0)) % 99991; return a; };
    const rate = v => v > 82 ? ['Xuất sắc', G] : v > 62 ? ['Rất tốt', G] : v > 42 ? ['Tốt', '#f2a33c'] : v > 22 ? ['Hợp lý', 'var(--muted)'] : ['Yếu', R];
    const rec = v => v > 70 ? ['Mua mạnh', G] : v > 45 ? ['Mua', G] : v > 25 ? ['Trung tính', '#f2a33c'] : ['-', 'var(--faint)'];
    const vnr = (snap.indices[0].value / snap.indices[0].prevClose - 1) * 100;
    const auth = FV.auth();
    let rows = codes.map(code => {
      const hv = h3(code, cur);
      const price = (h3(code, 'p') % 900 + 45) * 100;
      const upPct = (hv % 5200) / 100 + 8 + vnr;
      const neg = cur === 'Bị định giá cao nhất' || cur === 'Mã yếu nhất' || cur === 'Mức đáy 52 tuần';
      const fair = price * (1 + (neg ? -upPct : upPct) / 100);
      const [fhL, fhC] = rate(hv % 100), [dtL, dtC] = rate((hv >> 2) % 100), [ttL, ttC] = rate((hv >> 4) % 100), [slL, slC] = rate((hv >> 6) % 100), [rcL, rcC] = rec((hv >> 3) % 100);
      return { code, price: FV.fmt(price, 0), up: (neg ? '-' : '+') + FV.fmt(upPct, 2) + '%', upc: neg ? R : G, fair: FV.fmt(fair, 1),
        fhL, fhC, dtL, dtC, ttL, ttC, slL, slC, rcL, rcC,
        blur: auth ? 'none' : 'blur(5px)',
        go: () => auth ? FV.goStock(code) : FV.openLogin(),
        pe: FV.fmt((hv % 1400) / 100 + 2.5, 2), ev: FV.fmt((hv % 950) / 100 + 1.5, 2),
        cap: FV.fmt((hv % 1700) / 100 + 1.2, 2) + ' Ngàn Tỷ', _u: upPct };
    });
    rows.sort((a, b) => b._u - a._u);
    return { dgTabs, dgRows: rows };
  };
  // Giá vàng
  FV.goldVals = (comp, snap, nowStr) => {
    const oz = snap.fx[2].value, usd = snap.fx[0].value;
    const chg = snap.fx[2].change, chgPct = chg / (oz - chg) * 100;
    const vnWorld = oz * 1.20565 * usd;
    const sjcBuy = Math.round(vnWorld * 0.999 / 100000) * 100000 - 1500000;
    const sjcSell = sjcBuy + 2900000;
    const rBuy = sjcBuy - 500000, rSell = sjcSell - 1900000;
    const diff = sjcSell - vnWorld;
    const M = v => FV.fmt(Math.round(v / 100000) / 10, 1).replace('.', ',');
    const d = new Date(snap.time), p2 = x => String(x).padStart(2, '0');
    return Object.assign({
      goldDate: p2(d.getDate()) + '/' + p2(d.getMonth() + 1) + '/' + d.getFullYear(), goldNow: nowStr,
      goldSummary1: 'giá vàng miếng SJC hôm nay mua vào ' + M(sjcBuy) + ' triệu, bán ra ' + M(sjcSell) + ' triệu đồng/lượng.',
      goldSummary2: ' 9999 ở mức ' + M(rBuy) + ' - ' + M(rSell) + ' triệu đồng/lượng. ',
      goldSummary3: ' đạt ' + FV.fmt(oz, 0) + ' USD/ounce, quy đổi khoảng ' + M(vnWorld) + ' triệu đồng/lượng.',
      sjcBuy: FV.fmt(sjcBuy, 0), sjcSell: FV.fmt(sjcSell, 0), ringBuy: FV.fmt(rBuy, 0), ringSell: FV.fmt(rSell, 0),
      wOz: FV.fmt(oz, 2), wVnd: FV.fmt(Math.round(vnWorld), 0),
      wChg: FV.sign(chg, 2) + ' (' + FV.sign(chgPct, 2) + '%)', wChgC: chg >= 0 ? G : R,
      wDiff: (diff >= 0 ? '+' : '-') + FV.fmt(Math.abs(diff) / 1000000, 1) + 'Tr'
    }, FV.goldChart(comp, sjcSell));
  };
  FV.goldChart = (comp, sjcSell) => {
    const gr = comp.state.goldRange || '1Y', unit = comp.state.goldUnit || 'VND', inv = comp.state.invRange || '5Y';
    const lens = { '1M': 24, '3M': 66, '6M': 130, 'YTD': 165, '1Y': 250, 'Tất cả': 340 };
    const n = lens[gr] || 250;
    const cur = sjcSell / 1e6;
    const mk = (seed, vol, endV) => {
      const g = FV.gen(seed + gr, n, vol);
      const shaped = g.map((v, i) => 1 + (v - 0.5) * 0.55 + Math.sin(i / n * 5.2 + seed.length) * 0.13);
      const k = endV / shaped[n - 1];
      return shaped.map(v => v * k);
    };
    const sM = mk('gmieng', 0.10, cur), sN = mk('gnhan', 0.10, cur * 0.986), sT = mk('gtsuc', 0.11, cur * 0.978), sW = mk('gworld', 0.16, cur * 0.983);
    const pct = unit === '%';
    const conv = s => pct ? s.map(v => (v / s[0] - 1) * 100) : s;
    const cs = [sM, sN, sT, sW].map(conv);
    const xsets = { '1M': ['Tuần 1', 'Tuần 2', 'Tuần 3', 'Tuần 4'], '3M': ['Tháng 6', 'Tháng 7', 'Tháng 8'], '6M': ['Tháng 3', 'Tháng 4', 'Tháng 5', 'Tháng 6', 'Tháng 7', 'Tháng 8'], 'YTD': ['Tháng 1', 'Tháng 3', 'Tháng 5', 'Tháng 7'], '1Y': ['Tháng 9', 'Tháng 11', '2026', 'Tháng 3', 'Tháng 5', 'Tháng 7'], 'Tất cả': ['2022', '2023', '2024', '2025', '2026'] };
    comp._goldCD = { cs, pct, xs: xsets[gr] || xsets['1Y'] };
    const hi52 = Math.max.apply(null, sM), lo52 = Math.min.apply(null, sM);
    const ytdPct = (sM[n - 1] / sM[Math.max(0, n - Math.round(n * 0.62))] - 1) * 100;
    const y1Pct = (sM[n - 1] / sM[0] - 1) * 100;
    const invData = { 'YTD': [12.4, 6.2, 8.9, 1.8], '1Y': [15.4, 9.6, 12.3, 2.4], '3Y': [68.2, 21.4, 44.6, 7.8], '5Y': [152.5, 26.0, 87.2, 14.9], '10Y': [244.8, 96.3, 158.4, 28.6] };
    const invMax = Math.max.apply(null, invData[inv]);
    const invNames = [['Vàng miếng', 'SJC'], ['Cổ phiếu', '(VNINDEX)'], ['Chứng chỉ', 'quỹ (VEOF)'], ['Ngoại tệ', '(USD/VND)']];
    const cm = v => FV.fmt(v, 1).replace('.', ',');
    return {
      gStatCur: cm(cur) + ' tr', gStatHiAll: cm(hi52 * 1.028) + ' tr', gStatHi52: cm(hi52) + ' tr', gStatLo52: cm(lo52) + ' tr',
      gStatYtd: FV.sign(ytdPct, 1).replace('.', ',') + '%', gStatYtdC: ytdPct >= 0 ? G : R,
      gStatY1: FV.sign(y1Pct, 1).replace('.', ',') + '%', gStatY1C: y1Pct >= 0 ? G : R,
      goldRanges: ['1M', '3M', '6M', 'YTD', '1Y', 'Tất cả'].map(l => ({ label: l, click: () => comp.setState({ goldRange: l }), color: l === gr ? 'var(--link)' : 'var(--muted)', bb: l === gr ? 'var(--link)' : 'transparent' })),
      goldUnits: ['VND', '%'].map(l => ({ label: l, click: () => comp.setState({ goldUnit: l }), bg: l === unit ? 'var(--active)' : 'transparent', color: l === unit ? 'var(--text)' : 'var(--muted)' })),
      invTabs: ['YTD', '1Y', '3Y', '5Y', '10Y'].map(l => ({ label: l, click: () => comp.setState({ invRange: l }), bg: l === inv ? '#4c6ef5' : 'var(--panel2)', color: l === inv ? '#ffffff' : 'var(--muted)' })),
      invBars: invData[inv].map((v, i) => ({ val: FV.fmt(v, 1) + '%', h: Math.max(8, Math.round(v / invMax * 170)) + 'px', l1: invNames[i][0], l2: invNames[i][1] })),
      expertRows: [
        { title: 'PNJ: Cập nhật nhanh PNJ – KHÔNG ĐÁNH GIÁ', date: '31/07/2026', src: 'ACBS' },
        { title: 'SJC: Chênh lệch giá trong nước và thế giới thu hẹp', date: '22/07/2026', src: 'ACBS' },
        { title: 'PNJ: Cập nhật thông tin doanh nghiệp: CTCP Vàng bạc Đá quý Phú Nhuận (PNJ)', date: '16/07/2026', src: 'MAS' },
        { title: 'Vàng: Fed hạ lãi suất — động lực mới cho kim loại quý', date: '07/07/2026', src: 'ACBS' }
      ]
    };
  };
  // Bảng giá theo ngành
  FV.boardCols = (snap, theme) => {
    const vnr = (snap.indices[0].value / snap.indices[0].prevClose - 1) * 100;
    const sectors = [
      ['BẤT ĐỘNG SẢN', 'M3 21h18 M5 21V7l8-4v18 M19 21V11l-6-4', ['VHM', 'BCM', 'KBC', 'TCH', 'VRE', 'KDH', 'NLG', 'DXG']],
      ['CHỨNG KHOÁN', 'M3 3v18h18 M7 14l4-4 3 3 5-6', ['SSI', 'VIX', 'HCM', 'VND', 'VCI', 'MBS', 'SHS', 'FTS']],
      ['NGÂN HÀNG', 'M3 21h18 M3 10h18 M5 6l7-3 7 3 M4 10v11 M20 10v11 M8 14v3 M12 14v3 M16 14v3', ['VCB', 'CTG', 'TCB', 'BID', 'MBB', 'ACB', 'STB', 'VPB']],
      ['THÉP', 'M2 20h20 M4 16h16v4H4z M6 8h12v4H6z', ['HPG', 'HSG', 'NKG', 'TLH', 'POM', 'VGS', 'TVN', 'TIS']],
      ['DẦU KHÍ', 'M12 2.7l5.7 8.5a7 7 0 1 1-11.4 0z', ['GAS', 'PVS', 'PLX', 'PVD', 'BSR', 'PVC', 'OIL', 'PVT']],
      ['BÁN LẺ', 'M6 6h15l-1.5 9h-12z M6 6L5 2H2 M9 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2z M18 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2z', ['MWG', 'FRT', 'DGW', 'PET', 'PNJ', 'HTM', 'KDC', 'SAB']],
      ['HÓA CHẤT', 'M9 3h6 M10 3v6l-6 10a2 2 0 0 0 2 3h12a2 2 0 0 0 2-3L14 9V3', ['DGC', 'DPM', 'DCM', 'AAA', 'CSV', 'DPR', 'PHR', 'NHH']]
    ];
    const hp = c => { let a = 3; for (const x of c) a = (a * 37 + x.charCodeAt(0)) % 1009; return (a % 700) / 100 - 2.8; };
    return sectors.map(([name, d, codes]) => {
      const rows = codes.map(code => {
        const pct = Math.round((hp(code) + vnr * 0.35) * 100) / 100;
        const base = FV.chash(code);
        const price = base * (1 + pct / 100);
        const lightUi = theme === 'light';
        const col = pct >= 6.7 ? (lightUi ? '#9333ea' : '#c084fc') : pct >= 2 ? (lightUi ? '#047b46' : '#0da95f') : pct > 0.04 ? (lightUi ? '#14b8a6' : '#5eead4') : pct >= -0.04 ? (lightUi ? '#b45309' : '#f2c14e') : pct > -2 ? (lightUi ? '#e05d5d' : '#ff9f9f') : pct > -6.7 ? (lightUi ? '#b91c1c' : '#e23c3c') : (lightUi ? '#0e7490' : '#22d3ee');
        const bgc = pct >= 6.7 ? 'rgba(192,132,252,0.12)' : pct >= 2 ? 'rgba(13,169,95,0.14)' : pct > 0.04 ? 'rgba(94,234,212,0.08)' : pct >= -0.04 ? 'rgba(242,193,78,0.10)' : pct > -2 ? 'rgba(255,159,159,0.08)' : pct > -6.7 ? 'rgba(226,60,60,0.14)' : 'rgba(34,211,238,0.12)';
        return { code, price: FV.fmt(price, 2), chg: FV.sign(price - base, 2), pct: FV.sign(pct, 2) + '%', c: col, bg: bgc, _pct: pct };
      }).sort((a, b) => b._pct - a._pct);
      const avg = codes.reduce((a, code) => a + hp(code), 0) / codes.length + vnr * 0.35;
      return { name, d, pct: (avg >= 0 ? '▲' : '▼') + FV.sign(Math.abs(avg), 2).slice(1) + '%', pc: avg >= 0 ? G : R, rows, _avg: avg };
    }).sort((a, b) => b._avg - a._avg);
  };
  // Top cổ phiếu (3 panel)
  FV.topPanels = (comp, snap) => {
    const vnr = (snap.indices[0].value / snap.indices[0].prevClose - 1) * 100;
    const h2 = (c, m) => { let a = 11; for (const x of c + m) a = (a * 41 + x.charCodeAt(0)) % 99991; return a; };
    const exCodes = {
      HOSE: [['FPT', 'GAS', 'BSR', 'VIC', 'GVR', 'VHM', 'GEX', 'STB', 'MSN', 'GMD'], ['FUEVFVND', 'MWG', 'CTG', 'PLX', 'NVL', 'VHM', 'FUESSVFL', 'FPT', 'GEX', 'TCB'], ['GAS', 'E1VFVN30', 'PLX', 'MBB', 'MSN', 'SAB', 'VIC', 'BID', 'HDB', 'GMD']],
      HNX: [['SHS', 'PVS', 'CEO', 'IDC', 'MBS', 'HUT', 'TNG', 'VCS', 'LAS', 'NTP'], ['PVS', 'SHS', 'IDC', 'MBS', 'CEO', 'TNG', 'HUT', 'VCS', 'PVI', 'NTP'], ['PVS', 'SHS', 'MBS', 'IDC', 'CEO', 'NTP', 'PVI', 'TNG', 'HUT', 'LAS']],
      UPCOM: [['BSR', 'OIL', 'VGT', 'DDV', 'MCH', 'ACV', 'VEA', 'QNS', 'MSR', 'VGI'], ['ACV', 'BSR', 'MCH', 'VEA', 'QNS', 'OIL', 'VGI', 'MSR', 'VGT', 'DDV'], ['BSR', 'ACV', 'VEA', 'MCH', 'OIL', 'QNS', 'VGT', 'VGI', 'DDV', 'MSR']]
    };
    const defs = [
      { title: 'TOP 10 CỔ PHIẾU', ic: 'M8 21h8 M12 17v4 M17 4H7v5a5 5 0 0 0 10 0z M7 4H4v2a3 3 0 0 0 3 3 M17 4h3v2a3 3 0 0 1-3 3', hbg: 'linear-gradient(100deg,#0d2a6e,#123a9e 55%,#0d2a6e)', ac: '#4c9bff', grid: '22px 1.15fr 0.95fr 0.95fr 0.9fr 1.5fr', heads: ['#', 'Mã CK', 'Giá', 'Thay đổi', '%', 'KL'] },
      { title: 'GIAO DỊCH KHỐI NGOẠI', ic: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z M2 12h20 M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z', hbg: 'linear-gradient(100deg,#3b1174,#5b21b6 55%,#3b1174)', ac: '#c084fc', grid: '22px 1.6fr 1.25fr 1fr 1.1fr', heads: ['#', 'Mã CK', 'GT mua ròng', 'KL', 'GT (tỷ)'] },
      { title: 'GIAO DỊCH TỰ DOANH', ic: 'M4 7h16a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1z M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2', hbg: 'linear-gradient(100deg,#7a3803,#c2590a 55%,#7a3803)', ac: '#fb923c', grid: '22px 1.05fr 1.1fr 1.1fr 1fr 1.05fr', heads: ['#', 'Mã CK', 'GT mua', 'GT bán', 'M-B (tỷ)', 'GT ròng'] }
    ];
    const topEx = comp.state.topEx || ['HOSE', 'HOSE', 'HOSE'];
    return defs.map((df, pi) => {
      const ex = topEx[pi] || 'HOSE';
      const codes = exCodes[ex][pi];
      const rows = codes.map((code, ri) => {
        const hv = h2(code, ex + pi);
        const drift = 1 + vnr / 100 * (0.3 + (hv % 7) / 10);
        const cells = [{ t: String(ri + 1), c: 'var(--faint)', fw: '600', al: 'center' }, { t: code, c: df.ac, fw: '800', al: 'left' }];
        if (pi === 0) {
          const base = (hv % 180 + 15);
          const pct = ((hv % 570) / 100 + 0.3) * (vnr >= 0 ? 1 : -1) * drift;
          const price = base * (1 + pct / 100);
          cells.push({ t: FV.fmt(price * 1000, 0), c: 'var(--text)', fw: '600', al: 'right' });
          cells.push({ t: (pct >= 0 ? '▲ ' : '▼ ') + FV.fmt(Math.abs(price - base) * 1000, 0), c: pct >= 0 ? G : R, fw: '600', al: 'right' });
          cells.push({ t: FV.sign(pct, 2) + '%', c: pct >= 0 ? G : R, fw: '700', al: 'right' });
          cells.push({ t: FV.fmt((hv % 260 + 40) * 100000 * drift, 0), c: 'var(--muted)', fw: '400', al: 'right' });
        } else if (pi === 1) {
          const gt = (hv % 440 + 60) * drift;
          cells.push({ t: FV.fmt(gt, 2) + 'B', c: 'var(--text)', fw: '600', al: 'right' });
          cells.push({ t: FV.fmt(gt / (hv % 40 + 42), 2) + 'M', c: 'var(--muted)', fw: '400', al: 'right' });
          cells.push({ t: FV.fmt(gt / (10 - ri * 0.4), 2), c: G, fw: '700', al: 'right' });
        } else {
          const mua = (hv % 900 + 100) * drift / 10, ban = mua * ((hv % 17 + 78) / 100);
          cells.push({ t: FV.fmt(mua, 2) + 'B', c: 'var(--text)', fw: '600', al: 'right' });
          cells.push({ t: FV.fmt(ban, 2) + 'B', c: 'var(--muted)', fw: '400', al: 'right' });
          cells.push({ t: FV.fmt(mua + ban, 2), c: 'var(--muted)', fw: '400', al: 'right' });
          cells.push({ t: '▲ ' + FV.fmt(mua - ban, 2), c: G, fw: '700', al: 'right' });
        }
        return { cells, _k: code + ri };
      });
      return {
        title: df.title, ic: df.ic, hbg: df.hbg, ac: df.ac, grid: df.grid,
        heads: df.heads.map((hh, i2) => ({ t: hh, al: i2 === 0 ? 'center' : i2 === 1 ? 'left' : 'right' })),
        tabs: ['HOSE', 'HNX', 'UPCOM'].map(exn => ({ label: exn, click: () => { const te = (comp.state.topEx || ['HOSE', 'HOSE', 'HOSE']).slice(); te[pi] = exn; comp.setState({ topEx: te }); }, color: exn === ex ? df.ac : 'var(--muted)', bb: exn === ex ? df.ac : 'transparent' })),
        rows
      };
    });
  };
  // Thẻ nội dung (tin tức / ý tưởng / BCTC / lịch sự kiện / báo cáo)
  FV.cardSets = {
    'Ý tưởng đầu tư': [
      { tag: 'Ngân hàng', title: 'TCB — Định giá hấp dẫn sau nhịp điều chỉnh', sum: 'P/B 1.1x, ROE 18%. Kỳ vọng tăng trưởng tín dụng cải thiện trong nửa cuối năm.', date: '18/08/2026' },
      { tag: 'Công nghệ', title: 'FPT — Đà tăng trưởng mảng AI và chuyển đổi số', sum: 'Doanh thu ký mới khối công nghệ +28% YoY, hưởng lợi trực tiếp từ xu hướng AI.', date: '17/08/2026' },
      { tag: 'Bán lẻ', title: 'MWG — Bách Hóa Xanh đạt điểm hòa vốn', sum: 'Biên lợi nhuận cải thiện, kỳ vọng đóng góp lợi nhuận rõ rệt từ 2026.', date: '15/08/2026' },
      { tag: 'Thép', title: 'HPG — Hưởng lợi chu kỳ đầu tư công', sum: 'Sản lượng HRC phục hồi, Dung Quất 2 vận hành đủ công suất.', date: '14/08/2026' }
    ],
    'Phân tích báo cáo tài chính': [
      { tag: 'Quý 2/2026', title: 'VCB — Lợi nhuận +12% YoY, chất lượng tài sản tốt', sum: 'NIM ổn định 3.2%, nợ xấu dưới 1%, bộ đệm dự phòng dày.', date: '16/08/2026' },
      { tag: 'Quý 2/2026', title: 'VNM — Biên gộp cải thiện nhờ giá sữa bột giảm', sum: 'Biên gộp 42.5% (+180bps). Doanh thu nội địa phục hồi nhẹ.', date: '15/08/2026' },
      { tag: 'Quý 2/2026', title: 'GAS — Dòng tiền mạnh, kỳ vọng cổ tức tiền mặt cao', sum: 'Tiền ròng hơn 40.000 tỷ đồng, kỳ vọng cổ tức 60% mệnh giá.', date: '13/08/2026' },
      { tag: 'Hướng dẫn', title: 'Đọc nhanh BCTC: 5 chỉ số cần xem đầu tiên', sum: 'ROE, biên gộp, dòng tiền HĐKD, nợ vay/VCSH, vòng quay tồn kho.', date: '10/08/2026' }
    ],
    'Tin tức': [
      { tag: 'Thị trường', title: 'VN-Index tăng hơn 15 điểm, dòng tiền quay lại bluechip', sum: 'Thanh khoản khớp lệnh HOSE vượt 25.000 tỷ, khối ngoại mua ròng phiên thứ 3 liên tiếp.', date: 'Hôm nay 14:45' },
      { tag: 'Doanh nghiệp', title: 'Lợi nhuận quý 2/2026 nhóm VN30 tăng trưởng ấn tượng', sum: '24/30 doanh nghiệp vượt kế hoạch; ngân hàng và bán lẻ dẫn dắt đà tăng.', date: 'Hôm nay 11:20' },
      { tag: 'Phân tích', title: 'Nhận định phiên 19/08: Xu hướng tích cực tiếp diễn', sum: 'VN-Index hướng lên vùng 1.300 điểm; lưu ý rung lắc tại vùng cản tâm lý.', date: 'Hôm nay 08:30' },
      { tag: 'Kinh tế vĩ mô', title: 'Lạm phát Mỹ hạ nhiệt, Fed phát tín hiệu nới lỏng', sum: 'CPI tháng 7 thấp hơn dự báo; thị trường kỳ vọng Fed hạ lãi suất trong tháng 9.', date: 'Hôm qua 21:05' }
    ],
    'Lịch sự kiện': [
      { tag: '20/08/2026', title: 'HPG — GDKHQ nhận cổ tức tiền mặt 10%', sum: 'Ngày đăng ký cuối cùng 21/08, thanh toán dự kiến 05/09/2026.', date: 'Sắp diễn ra' },
      { tag: '22/08/2026', title: 'FPT — Công bố kết quả kinh doanh tháng 7', sum: 'Dự kiến doanh thu lũy kế 7 tháng +21% YoY theo ước tính của khối phân tích.', date: 'Sắp diễn ra' },
      { tag: '25/08/2026', title: 'VNM — ĐHCĐ bất thường về phương án cổ tức', sum: 'Trình phương án nâng tỷ lệ cổ tức tiền mặt năm 2026 lên 45% mệnh giá.', date: 'Đã chốt quyền' },
      { tag: '28/08/2026', title: 'GAS — Chốt quyền tham dự ĐHCĐ bất thường', sum: 'Thảo luận kế hoạch đầu tư kho LNG giai đoạn 2 tại Thị Vải.', date: 'Đã công bố' }
    ],
    'Báo cáo': [
      { tag: 'Chiến lược', title: 'Báo cáo chiến lược tháng 8/2026', sum: 'Duy trì tỷ trọng cổ phiếu 70%. Ưu tiên ngân hàng, công nghệ, đầu tư công.', date: '01/08/2026' },
      { tag: 'Ngành', title: 'Ngành ngân hàng: NIM tạo đáy, chi phí vốn giảm', sum: 'Kỳ vọng NIM phục hồi từ quý 4/2026; ưu tiên TCB, MBB, CTG.', date: '11/08/2026' },
      { tag: 'Vĩ mô', title: 'Cập nhật vĩ mô: Tỷ giá ổn định, xuất khẩu tăng tốc', sum: 'Xuất khẩu 7 tháng +14% YoY; dự trữ ngoại hối cải thiện hỗ trợ tỷ giá.', date: '08/08/2026' },
      { tag: 'Doanh nghiệp', title: 'FPT — Cập nhật định giá sau KQKD quý 2', sum: 'Nâng giá mục tiêu lên 145.000 đồng/cp, khuyến nghị MUA.', date: '05/08/2026' }
    ]
  };
  FV.toolDefs = [
    ['Tính lãi suất', 'M4 2h16v20H4z M8 6h8 M8 10h.01 M12 10h.01 M16 10h.01 M8 14h.01 M12 14h.01 M16 14h.01 M8 18h.01 M12 18h.01 M16 18h.01', 'Tính lãi kép cho khoản đầu tư theo số vốn, lãi suất và kỳ hạn.'],
    ['Mua nhà vs Thuê nhà', 'M3 9.5L12 3l9 6.5 M5 10v10h14V10', 'So sánh chi phí ròng mua nhà và thuê nhà, tìm điểm hoà vốn theo năm.'],
    ['Tích sản cổ phiếu', 'M12 2v20 M17 7H9.5a2.5 2.5 0 0 0 0 5h5a2.5 2.5 0 0 1 0 5H6', 'Mô phỏng DCA cổ phiếu hàng tháng, cổ tức tiền mặt tái đầu tư.'],
    ['Siêu biểu đồ', 'M3 3v18h18 M7 16l4-6 3 3 5-8', 'Biểu đồ nến chuyên sâu với EMA, khối lượng và tín hiệu mua bán.'],
    ['Bộ lọc cổ phiếu', 'M22 3H2l8 9.46V19l4 2v-8.54z', 'Lọc cổ phiếu theo ngành, vốn hóa, P/E và xu hướng giá.']
  ];
  // Menu định nghĩa (Sidebar + Header)
  FV.sideDef = [
    ['Thị trường', 'M22 7l-8.5 8.5-5-5L2 17 M16 7h6v6', 'Chỉ số'],
    ['Cổ phiếu', 'M12 20V10 M18 20V4 M6 20v-4', 'Bảng giá thông minh'],
    ['Danh mục', 'M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z', 'Danh mục theo dõi'],
    ['Tin tức', 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z M14 2v6h6 M16 13H8 M16 17H8', 'Tin tức'],
    ['Lịch sự kiện', 'M3 6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z M16 2v4 M8 2v4 M3 10h18', 'Lịch sự kiện'],
    ['Báo cáo', 'M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2 M8 2h8v4H8z', 'Báo cáo'],
    ['Công cụ', 'M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z', 'Công cụ'],
    ['Cài đặt', 'M4 21v-7 M4 10V3 M12 21v-9 M12 8V3 M20 21v-5 M20 12V3 M1 14h6 M9 8h6 M17 16h6', 'Cài đặt']
  ];
  FV.headerMenus = {
    mktItems: [
      { label: 'Bảng giá thông minh', d: 'M3 3v18h18 M7 14l4-4 3 3 5-6' },
      { label: 'Chỉ số', d: 'M12 20V10 M18 20V4 M6 20v-4' },
      { label: 'Giá Vàng', d: 'M12 2l3 6 6 .9-4.5 4.2 1.1 6.4L12 16.5 6.4 19.5l1.1-6.4L3 8.9 9 8z' },
      { label: 'Tỷ Giá', d: 'M17 3l4 4-4 4 M21 7H7 M7 21l-4-4 4-4 M3 17h14' },
      { label: 'Hàng Hóa', d: 'M21 8l-9-5-9 5v8l9 5 9-5z M12 13L3 8 M12 13l9-5 M12 13v9' }
    ],
    stkItems: [
      { label: 'Danh mục theo dõi', d: 'M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z' },
      { label: 'Định giá cổ phiếu', d: 'M12 1v22 M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6' },
      { label: 'Ý tưởng đầu tư', d: 'M9 18h6 M10 22h4 M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.4 1 2.3h6c0-.9.4-1.8 1-2.3A7 7 0 0 0 12 2z' },
      { label: 'Khuyến nghị nổi bật', d: 'M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z' }
    ],
    anaItems: [
      { label: 'Top cổ phiếu', d: 'M8 21h8 M12 17v4 M17 4H7v5a5 5 0 0 0 10 0z M7 4H4v2a3 3 0 0 0 3 3 M17 4h3v2a3 3 0 0 1-3 3' },
      { label: 'Phân tích báo cáo tài chính', d: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z M14 2v6h6 M8 16l2-2 2 1 3-4' }
    ],
    toolItems: [
      { label: 'Tính lãi suất', d: 'M4 2h16v20H4z M8 6h8 M8 10h.01 M12 10h.01 M16 10h.01 M8 14h.01 M12 14h.01 M16 14h.01 M8 18h.01 M12 18h.01 M16 18h.01' },
      { label: 'Mua nhà vs Thuê nhà', d: 'M3 9.5L12 3l9 6.5 M5 10v10h14V10' },
      { label: 'Tích sản cổ phiếu', d: 'M12 2v20 M17 7H9.5a2.5 2.5 0 0 0 0 5h5a2.5 2.5 0 0 1 0 5H6' },
      { label: 'Siêu biểu đồ', d: 'M3 3v18h18 M7 16l4-6 3 3 5-8' },
      { label: 'Bộ lọc cổ phiếu', d: 'M22 3H2l8 9.46V19l4 2v-8.54z' }
    ]
  };
  // Bong bóng dòng tiền (canvas vật lý) — port nguyên bản
  FV.stopBubbles = comp => { if (comp._bubRaf) { cancelAnimationFrame(comp._bubRaf); comp._bubRaf = null; } };
  FV.syncBubbles = (comp, heat, active, theme) => {
    comp._bubHeat = heat; comp._bubTheme = theme;
    if (!active) { FV.stopBubbles(comp); return; }
    if (comp._bubRaf) return;
    if (!comp._balls) {
      comp._balls = heat.map((hm, i) => ({ code: hm.code, pct: hm.pct, x: 60 + (i * 173) % 800, y: 50 + (i * 97) % 300, vx: ((i * 7919) % 100 - 50) / 90, vy: ((i * 104729) % 100 - 50) / 90 }));
    }
    const step = () => {
      comp._bubRaf = null;
      const wrap = document.getElementById('dtk-bubble-wrap');
      let cv = null;
      if (wrap) {
        cv = wrap.querySelector('canvas');
        if (!cv) { cv = document.createElement('canvas'); cv.style.cssText = 'width:100%;height:100%;display:block'; wrap.appendChild(cv); }
      }
      if (cv && cv.isConnected) {
        const dpr = window.devicePixelRatio || 1;
        const W = cv.clientWidth || 900, H = cv.clientHeight || 400;
        if (cv.width !== W * dpr) { cv.width = W * dpr; cv.height = H * dpr; }
        const ctx = cv.getContext('2d');
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, W, H);
        const balls = comp._balls;
        const pmap = Object.fromEntries(comp._bubHeat.map(h => [h.code, h.pct]));
        for (const b of balls) { if (pmap[b.code] !== undefined) b.pct = pmap[b.code]; b.r = 26 + Math.min(5.5, Math.abs(b.pct)) * 8; }
        for (const b of balls) {
          b.x += b.vx; b.y += b.vy;
          if (b.x - b.r < 0) { b.x = b.r; b.vx = Math.abs(b.vx); }
          if (b.x + b.r > W) { b.x = W - b.r; b.vx = -Math.abs(b.vx); }
          if (b.y - b.r < 0) { b.y = b.r; b.vy = Math.abs(b.vy); }
          if (b.y + b.r > H) { b.y = H - b.r; b.vy = -Math.abs(b.vy); }
        }
        for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) {
          const a = balls[i], c = balls[j];
          const dx = c.x - a.x, dy = c.y - a.y, d = Math.hypot(dx, dy) || 0.01, min = a.r + c.r;
          if (d < min) {
            const nx = dx / d, ny = dy / d, ov = (min - d) / 2;
            a.x -= nx * ov; a.y -= ny * ov; c.x += nx * ov; c.y += ny * ov;
            const dv = (a.vx - c.vx) * nx + (a.vy - c.vy) * ny;
            if (dv > 0) { a.vx -= dv * nx; a.vy -= dv * ny; c.vx += dv * nx; c.vy += dv * ny; }
          }
        }
        const drawOrder = balls.slice().sort((a2, b2) => b2.r - a2.r);
        for (const b of drawOrder) {
          const ceilHit = b.pct >= 6.5, floorHit = b.pct <= -6.5;
          const up = b.pct > 0.04, dn = b.pct < -0.04;
          const mag = Math.min(1, Math.abs(b.pct) / 4.5);
          let hue, sat, l1, l2, l3;
          if (ceilHit) { hue = 275; sat = 90; l1 = 66; l2 = 52; l3 = 32; }
          else if (floorHit) { hue = 197; sat = 92; l1 = 62; l2 = 47; l3 = 28; }
          else if (up) { hue = 152 - mag * 10; sat = 88; l1 = 62 - mag * 6; l2 = 44 - mag * 10; l3 = 26 - mag * 8; }
          else if (dn) { hue = 356; sat = 86; l1 = 64 - mag * 6; l2 = 48 - mag * 10; l3 = 28 - mag * 8; }
          else { hue = 42; sat = 92; l1 = 62; l2 = 48; l3 = 30; }
          const C = (l, a = 1) => 'hsla(' + hue + ',' + sat + '%,' + l + '%,' + a + ')';
          ctx.save();
          ctx.shadowColor = C(l2, 0.55); ctx.shadowBlur = b.r * 0.55;
          const g = ctx.createRadialGradient(b.x - b.r * 0.35, b.y - b.r * 0.4, b.r * 0.1, b.x, b.y, b.r);
          g.addColorStop(0, C(Math.min(78, l1 + 16))); g.addColorStop(0.35, C(l1)); g.addColorStop(0.75, C(l2)); g.addColorStop(1, C(l3));
          ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill(); ctx.restore();
          ctx.beginPath(); ctx.arc(b.x, b.y, b.r - 1, 0, Math.PI * 2); ctx.lineWidth = 2; ctx.strokeStyle = C(Math.min(80, l1 + 14), 0.9); ctx.stroke();
          const hl = ctx.createRadialGradient(b.x - b.r * 0.38, b.y - b.r * 0.45, 0, b.x - b.r * 0.38, b.y - b.r * 0.45, b.r * 0.5);
          hl.addColorStop(0, 'rgba(255,255,255,0.55)'); hl.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.beginPath(); ctx.arc(b.x - b.r * 0.3, b.y - b.r * 0.35, b.r * 0.45, 0, Math.PI * 2); ctx.fillStyle = hl; ctx.fill();
          ctx.textAlign = 'center';
          ctx.save();
          ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 4; ctx.shadowOffsetY = 1;
          ctx.fillStyle = '#ffffff';
          ctx.font = '800 ' + Math.max(11, b.r * 0.42) + "px 'Be Vietnam Pro', sans-serif";
          ctx.fillText(b.code, b.x, b.y - 2);
          ctx.font = '700 ' + Math.max(9.5, b.r * 0.3) + "px 'Be Vietnam Pro', sans-serif";
          ctx.fillStyle = 'rgba(255,255,255,0.92)';
          ctx.fillText((b.pct >= 0 ? '+' : '') + b.pct.toFixed(2) + '%', b.x, b.y + Math.max(11, b.r * 0.36));
          ctx.restore();
        }
      }
      comp._bubRaf = requestAnimationFrame(step);
    };
    comp._bubRaf = requestAnimationFrame(step);
  };
  window.dispatchEvent(new Event('fv-ready'));
})();
