(function () {
    var core = window.ToolsCore;
    var TOOLS = ['timestamp', 'week', 'json', 'yaml', 'md5', 'codec', 'jwt', 'url', 'uuid', 'regex', 'radix', 'diff', 'letters', 'case'];
    var JSON_SAMPLE = '{"name":"Ada","ok":true,"tools":["timestamp","json","yaml"]}';
    var YAML_SAMPLE = 'name: Ada\nrole: engineer\ntools:\n  - timestamp\n  - json\n  - yaml\nactive: true\n';
    var YAML_BAD = 'name: Ada\ntools: [\n';
    var JWT_VALID = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkN5dCIsImlhdCI6MTUxNjIzOTAyMiwiZXhwIjo0MTAyNDQ0ODAwfQ.90v3uD-D8KsofR_uE6VNqrk6n_zUHXUHEm5Hylr9uDw';
    var JWT_EXPIRED = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkN5dCIsImlhdCI6MTUxNjIzOTAyMiwiZXhwIjoxNTE2MjM5MDIzfQ.YF6G-VZUtTAL27p6J0SUn98ix0NCBzvTlIMCAVEI8_E';
    var state = {
        tool: 'timestamp',
        tsUnit: 'auto',
        relDir: 'ago',
        relUnit: 'day',
        jsonIndent: 2,
        file: null,
        jwt: null,
        jwtVerify: null,
        nowMs: 0,
        urlMode: 'encode',
        radixBase: 10,
        regexFlags: { i: false, m: false },
        diffView: 'split',
        diffIndex: 0,
        diffBlocks: [],
        diffLeftName: 'original',
        diffRightName: 'modified',
        diffLeftFile: null,
        diffRightFile: null,
        diffZoom: 100,
        diffWrap: false,
        diffScrollSync: false
    };
    var DIFF_FILE_LIMIT = 1572864;
    var toastTimer = 0;

    var ZH = {
        'tools.copied': '已複製',
        'tools.copyEmpty': '沒有可以複製的內容',
        'tools.copy': '複製',
        'tools.timestamp.unitLabel': '單位',
        'tools.timestamp.detected': '自動判斷為{unit}',
        'tools.timestamp.local': '本地',
        'tools.timestamp.utc': 'UTC',
        'tools.timestamp.iso': 'ISO',
        'tools.timestamp.weekday': '星期',
        'tools.timestamp.relative': '相對',
        'tools.timestamp.seconds': '秒',
        'tools.timestamp.milliseconds': '毫秒',
        'tools.timestamp.units.s': '秒',
        'tools.timestamp.units.ms': '毫秒',
        'tools.timestamp.units.us': '微秒',
        'tools.timestamp.units.ns': '奈秒',
        'tools.rel.now': '剛剛',
        'tools.rel.ago': '{n} {unit}前',
        'tools.rel.in': '{n} {unit}後',
        'tools.rel.units.second': '秒',
        'tools.rel.units.minute': '分鐘',
        'tools.rel.units.hour': '小時',
        'tools.rel.units.day': '天',
        'tools.rel.units.month': '個月',
        'tools.rel.units.year': '年',
        'tools.json.valid': 'JSON 正確',
        'tools.yaml.valid': 'YAML 正確',
        'tools.yaml.emptyDoc': '這份 YAML 是空的',
        'tools.yaml.docs': '共 {count} 份文件，都正確',
        'tools.yaml.errorAt': '第 {line} 行、第 {column} 欄：{message}',
        'tools.md5.text': '文字',
        'tools.md5.file': '檔案',
        'tools.md5.sha': 'SHA-256',
        'tools.md5.working': '計算中…',
        'tools.md5.fileMeta': '{name} · {size}',
        'tools.jwt.verified': '簽章正確',
        'tools.jwt.invalidSig': '簽章不符',
        'tools.jwt.expired': '已過期',
        'tools.jwt.notYet': '尚未生效',
        'tools.jwt.valid': '有效',
        'tools.jwt.claimExp': '到期 exp',
        'tools.jwt.claimNbf': '生效 nbf',
        'tools.jwt.claimIat': '簽發 iat',
        'tools.jwt.showSecret': '顯示密鑰',
        'tools.jwt.hideSecret': '隱藏密鑰',
        'tools.errors.empty': '請先貼上內容',
        'tools.errors.invalid-number': '這不是時間戳。日期請用右邊的欄位。',
        'tools.errors.invalid-date': '沒辦法讀這個日期。可以試 2024-01-02 15:04:05',
        'tools.errors.invalid-relative': '請輸入 0 以上的整數，並選擇單位。',
        'tools.timestamp.offsetTitle': '相對時間',
        'tools.errors.invalid-hex': 'Hex 格式不對',
        'tools.errors.invalid-base64': 'Base64 格式不對',
        'tools.errors.invalid-utf8': '轉成文字時遇到不是 UTF-8 的位元組',
        'tools.errors.invalid-json': 'JSON 格式不對',
        'tools.errors.invalid-jwt': '這不像 JWT。需要 header.payload.signature 三段',
        'tools.errors.out-of-range': '這個時間超出可以表示的範圍',
        'tools.errors.unsupported-alg': '目前只驗證 HS256、HS384、HS512',
        'tools.errors.no-signature': '這個 token 沒有簽章',
        'tools.errors.empty-secret': '請輸入密鑰',
        'tools.errors.no-webcrypto': '這個環境不能驗證簽章',
        'tools.errors.generic': '沒辦法處理這份內容',
        'tools.errors.yaml-missing': 'YAML 解析器沒有載入',
        'tools.errors.invalid-url': '這段內容解不開',
        'tools.errors.invalid-regex': '這個正規表示式不正確',
        'tools.errors.too-large': '超過 2000 行，請先縮短再比對',
        'tools.errors.not-text': '這不像文字檔，請改貼文字或換一個檔',
        'tools.errors.file-too-large': '檔案超過 1.5 MB，請先縮小再比較',
        'tools.diff.summary': '多了 {added} 行，少了 {removed} 行',
        'tools.diff.same': '兩段一樣',
        'tools.diff.fileMeta': '{name} · {size}',
        'tools.diff.unified': '單欄合併',
        'tools.diff.split': '左右並排',
        'tools.diff.ignoreWs': '忽略空白',
        'tools.diff.ignoreCase': '忽略大小寫',
        'tools.diff.ignoreBlank': '忽略空白行',
        'tools.diff.wrap': '長行換行',
        'tools.diff.zoomOut': '縮小',
        'tools.diff.zoomIn': '放大',
        'tools.diff.zoomReset': '重設',
        'tools.diff.zoomLabel': '文字大小',
        'tools.searchLabel': '搜尋工具',
        'tools.searchPlaceholder': '搜尋工具',
        'tools.searchEmpty': '沒有符合的工具',
        'tools.navCollapse': '收合工具列',
        'tools.navExpand': '展開工具列',
        'tools.diff.prev': '上一個差異',
        'tools.diff.next': '下一個差異',
        'tools.diff.swap': '對調',
        'tools.diff.copy': '複製 unified diff',
        'tools.diff.index': '{current} / {total}',
        'tools.diff.none': '0 / 0',
        'tools.url.protocol': '協定',
        'tools.url.host': '主機',
        'tools.url.path': '路徑',
        'tools.url.params': '參數',
        'tools.regex.count': '找到 {count} 個',
        'tools.radix.bin': '二進位',
        'tools.radix.oct': '八進位',
        'tools.radix.dec': '十進位',
        'tools.radix.hex': '十六進位',
        'tools.letters.upper': '大寫',
        'tools.letters.lower': '小寫',
        'tools.letters.title': '字首大寫',
        'tools.letters.sentence': '句首大寫',
        'tools.case.camel': '小駝峰',
        'tools.case.pascal': '大駝峰',
        'tools.case.snake': '底線',
        'tools.case.kebab': '連字號',
        'tools.case.constant': '常數'
    };

    function lang() {
        return (typeof i18n !== 'undefined' && i18n.currentLang) || 'zh';
    }

    function t(key) {
        if (typeof i18n !== 'undefined' && i18n.translations && i18n.t) {
            var value = i18n.t(key);
            if (value && value !== key) return value;
        }
        return ZH[key] || key;
    }

    function tf(key, vars) {
        return t(key).replace(/\{(\w+)\}/g, function (_, name) {
            return vars[name] == null ? '' : String(vars[name]);
        });
    }

    function pad(n) {
        return String(n).padStart(2, '0');
    }

    function locale() {
        return { zh: 'zh-Hant', en: 'en', ja: 'ja' }[lang()] || 'zh-Hant';
    }

    function formatLocal(date) {
        return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()) + ' ' +
            pad(date.getHours()) + ':' + pad(date.getMinutes()) + ':' + pad(date.getSeconds());
    }

    function formatUtc(date) {
        return date.getUTCFullYear() + '-' + pad(date.getUTCMonth() + 1) + '-' + pad(date.getUTCDate()) + ' ' +
            pad(date.getUTCHours()) + ':' + pad(date.getUTCMinutes()) + ':' + pad(date.getUTCSeconds()) + ' UTC';
    }

    function weekday(date) {
        return new Intl.DateTimeFormat(locale(), { weekday: 'long' }).format(date);
    }

    function zoneLabel(date) {
        var tz = 'local';
        try {
            tz = Intl.DateTimeFormat().resolvedOptions().timeZone || tz;
        } catch (e) {}
        var offset = -date.getTimezoneOffset();
        var sign = offset >= 0 ? '+' : '-';
        var abs = Math.abs(offset);
        return tz + ' (UTC' + sign + pad(Math.floor(abs / 60)) + ':' + pad(abs % 60) + ')';
    }

    function relativeText(targetMs, nowMs) {
        var parts = core.relativeParts(targetMs, nowMs);
        if (parts.key === 'now') return t('tools.rel.now');
        var unit = t('tools.rel.units.' + parts.unit);
        if (lang() === 'en' && parts.n !== 1) unit += 's';
        return tf(parts.key === 'ago' ? 'tools.rel.ago' : 'tools.rel.in', { n: parts.n, unit: unit });
    }

    function errorText(err) {
        var code = err && err.code ? err.code : 'generic';
        var base = t('tools.errors.' + code);
        if (base === 'tools.errors.' + code) base = t('tools.errors.generic');
        if (err && err.detail && (code === 'invalid-json' || code === 'unsupported-alg')) {
            return base + (err.detail ? ' — ' + err.detail : '');
        }
        return base;
    }

    function toast(message) {
        var el = document.getElementById('tkToast');
        if (!el) return;
        el.textContent = message;
        el.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () { el.classList.remove('show'); }, 1600);
    }

    function copyText(text) {
        var value = text == null ? '' : String(text);
        if (!value.trim() || value === '—') {
            toast(t('tools.copyEmpty'));
            return;
        }
        var done = function () { toast(t('tools.copied')); };
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(value).then(done).catch(function () {
                fallbackCopy(value);
                done();
            });
            return;
        }
        fallbackCopy(value);
        done();
    }

    function fallbackCopy(value) {
        var area = document.createElement('textarea');
        area.value = value;
        area.setAttribute('readonly', '');
        area.style.position = 'fixed';
        area.style.left = '-9999px';
        document.body.appendChild(area);
        area.select();
        try { document.execCommand('copy'); } catch (e) {}
        area.remove();
    }

    function byId(id) {
        return document.getElementById(id);
    }

    function setBanner(el, kind, message) {
        if (!el) return;
        if (!message) {
            el.hidden = true;
            el.className = 'tk-banner';
            el.textContent = '';
            return;
        }
        el.hidden = false;
        el.className = 'tk-banner ' + (kind || '');
        el.textContent = message;
    }

    function scrollTabIntoView(tab) {
        if (!tab) return;
        var scroller = tab.closest('.tk-tabs');
        if (!scroller) return;
        var tabRect = tab.getBoundingClientRect();
        var box = scroller.getBoundingClientRect();
        if (tabRect.top < box.top) scroller.scrollTop -= box.top - tabRect.top;
        else if (tabRect.bottom > box.bottom) scroller.scrollTop += tabRect.bottom - box.bottom;
        if (tabRect.left < box.left) scroller.scrollLeft -= box.left - tabRect.left;
        else if (tabRect.right > box.right) scroller.scrollLeft += tabRect.right - box.right;
    }

    function selectTool(id) {
        if (TOOLS.indexOf(id) < 0) id = 'timestamp';
        state.tool = id;
        document.querySelectorAll('[data-tool]').forEach(function (btn) {
            var on = btn.getAttribute('data-tool') === id;
            btn.classList.toggle('is-active', on);
            btn.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        document.querySelectorAll('[data-panel]').forEach(function (panel) {
            panel.hidden = panel.getAttribute('data-panel') !== id;
        });
        if (location.hash !== '#' + id) history.replaceState(null, '', '#' + id);
        var activeTab = document.getElementById('tab-' + id);
        scrollTabIntoView(activeTab);
        if (id === 'uuid' && byId('uuidOut') && !byId('uuidOut').textContent) renderUuids(1);
        if (isMobileNav() && state.navOpen) setMobileNav(false, true);
    }

    function isMobileNav() {
        return window.matchMedia('(max-width: 900px)').matches;
    }

    function labelToolTabs() {
        document.querySelectorAll('.tk-tab').forEach(function (tab) {
            var name = tab.querySelector('strong');
            var text = name ? name.textContent : '';
            tab.setAttribute('aria-label', text);
            tab.setAttribute('title', text);
        });
    }

    function syncNavToggle() {
        var button = byId('toolNavToggle');
        if (!button) return;
        var expanded = isMobileNav() ? state.navOpen : !state.navCollapsed;
        button.setAttribute('aria-expanded', expanded ? 'true' : 'false');
        button.setAttribute('aria-label', t(expanded ? 'tools.navCollapse' : 'tools.navExpand'));
    }

    function setDesktopNav(collapsed) {
        state.navCollapsed = !!collapsed;
        document.body.classList.toggle('tools-nav-collapsed', state.navCollapsed && !isMobileNav());
        try { localStorage.setItem('toolsNavCollapsed', state.navCollapsed ? '1' : '0'); } catch (err) {}
        if (state.navCollapsed) {
            document.querySelectorAll('.tk-tab').forEach(function (tab) { tab.hidden = false; });
            document.querySelectorAll('.tk-nav-group').forEach(function (group) { group.hidden = false; });
            var empty = byId('toolSearchEmpty');
            if (empty) empty.hidden = true;
        } else {
            filterTools();
        }
        syncNavToggle();
    }

    function setMobileNav(open, restoreFocus) {
        state.navOpen = !!open;
        document.body.classList.toggle('tools-nav-open', state.navOpen);
        var backdrop = byId('toolNavBackdrop');
        var sidebar = byId('toolSidebar');
        if (backdrop) backdrop.hidden = !state.navOpen;
        if (sidebar) sidebar.setAttribute('aria-hidden', state.navOpen || !isMobileNav() ? 'false' : 'true');
        syncNavToggle();
        if (!restoreFocus) return;
        if (state.navOpen) {
            var tabs = byId('toolTabs');
            if (tabs) tabs.scrollTop = 0;
            var search = byId('toolSearch');
            if (search) search.focus();
        } else if (byId('toolNavToggle')) {
            byId('toolNavToggle').focus();
        }
    }

    function toggleToolNav() {
        if (isMobileNav()) setMobileNav(!state.navOpen, true);
        else setDesktopNav(core.nextNavCollapsed(state.navCollapsed));
    }

    function renderNow() {
        var now = new Date();
        state.nowMs = now.getTime();
        var sec = Math.floor(now.getTime() / 1000);
        var secEl = byId('nowSec');
        secEl.textContent = String(sec);
        secEl.dataset.raw = String(sec);
        secEl.dataset.ms = String(now.getTime());
        byId('nowLocal').textContent = formatLocal(now) + '\n' + weekday(now);
        byId('nowUtc').textContent = formatUtc(now);
        byId('nowIso').textContent = now.toISOString();
        byId('nowZone').textContent = zoneLabel(now);
        if (byId('relAmount')) renderRelative();
        renderWeek();
    }

    function renderWeek() {
        var number = byId('weekNumber');
        var input = byId('weekDate');
        if (!number || !input) return;
        var live = !input.value;
        var ms = state.nowMs || Date.now();
        if (!live) {
            var parts = input.value.split('-');
            ms = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]), 12).getTime();
        }
        var info;
        try {
            info = core.weekOf(ms);
        } catch (err) {
            return;
        }
        var iso = info.isoYear + '-W' + pad(info.isoWeek);
        number.textContent = String(info.isoWeek);
        number.dataset.raw = String(info.isoWeek);
        number.dataset.iso = iso;
        byId('weekCaption').textContent = tf('tools.week.caption', { year: info.isoYear, week: info.isoWeek });
        byId('weekEyebrow').textContent = live ? t('tools.week.live') : info.date;
        byId('weekLive').hidden = !live;
        byId('weekIso').textContent = iso;
        byId('weekRange').textContent = info.monday + ' – ' + info.sunday;
        byId('weekMonth').textContent = tf('tools.week.monthValue', { week: info.monthWeek });
        var picked = live ? new Date(state.nowMs || Date.now()) : new Date(ms);
        byId('weekDay').textContent = info.date + ' ' + weekday(picked);
    }

    function fillResult(el, rows) {
        el.replaceChildren();
        rows.forEach(function (row) {
            var line = document.createElement('div');
            line.className = 'tk-result-row';
            var label = document.createElement('span');
            label.textContent = row.label;
            var value = document.createElement('code');
            value.textContent = row.value;
            var button = document.createElement('button');
            button.type = 'button';
            button.className = 'tk-btn tiny';
            button.textContent = t('tools.copy');
            button.addEventListener('click', function () { copyText(value.textContent); });
            line.append(label, value, button);
            el.append(line);
        });
    }

    function paintRows(el, rows) {
        var existing = el.querySelectorAll('.tk-result-row');
        var same = existing.length === rows.length;
        if (same) {
            existing.forEach(function (line, index) {
                var label = line.querySelector('span');
                if (!label || label.textContent !== rows[index].label) same = false;
            });
        }
        if (!same) {
            fillResult(el, rows);
            return;
        }
        existing.forEach(function (line, index) {
            line.querySelector('code').textContent = rows[index].value;
        });
    }

    function timeRows(msNumber) {
        var date = new Date(msNumber);
        return [
            { label: t('tools.timestamp.local'), value: formatLocal(date) },
            { label: t('tools.timestamp.utc'), value: formatUtc(date) },
            { label: t('tools.timestamp.iso'), value: date.toISOString() },
            { label: t('tools.timestamp.weekday'), value: weekday(date) },
            { label: t('tools.timestamp.relative'), value: relativeText(msNumber, state.nowMs || Date.now()) },
            { label: t('tools.timestamp.seconds'), value: core.parseTimestamp(String(msNumber), 'ms').secondsText },
            { label: t('tools.timestamp.milliseconds'), value: String(msNumber) }
        ];
    }

    function renderTimestamp() {
        var input = byId('tsInput');
        var error = byId('tsError');
        var result = byId('tsResult');
        var hint = byId('tsHint');
        if (!input || !input.value.trim()) {
            setBanner(error, '', '');
            result.replaceChildren();
            hint.hidden = false;
            return;
        }
        hint.hidden = true;
        try {
            var parsed = core.parseTimestamp(input.value, state.tsUnit);
            setBanner(error, '', '');
            var unitName = t('tools.timestamp.units.' + parsed.unit);
            var rows = [{
                label: t('tools.timestamp.unitLabel'),
                value: state.tsUnit === 'auto' ? tf('tools.timestamp.detected', { unit: unitName }) : unitName
            }].concat(timeRows(parsed.msNumber).slice(0, 5), [
                { label: t('tools.timestamp.seconds'), value: parsed.secondsText },
                { label: t('tools.timestamp.milliseconds'), value: parsed.millisecondsText }
            ]);
            fillResult(result, rows);
        } catch (err) {
            result.replaceChildren();
            setBanner(error, 'err', errorText(err));
        }
    }

    function renderDate() {
        var input = byId('dateInput');
        var error = byId('dateError');
        var result = byId('dateResult');
        if (!input || !input.value.trim()) {
            setBanner(error, '', '');
            result.replaceChildren();
            return;
        }
        try {
            var parsed = core.parseDateInput(input.value);
            setBanner(error, '', '');
            var date = new Date(parsed.msNumber);
            fillResult(result, [
                { label: t('tools.timestamp.seconds'), value: parsed.secondsText },
                { label: t('tools.timestamp.milliseconds'), value: parsed.millisecondsText },
                { label: t('tools.timestamp.local'), value: formatLocal(date) },
                { label: t('tools.timestamp.utc'), value: formatUtc(date) },
                { label: t('tools.timestamp.iso'), value: date.toISOString() }
            ]);
        } catch (err) {
            result.replaceChildren();
            setBanner(error, 'err', errorText(err));
        }
    }

    function syncRelPresets() {
        var raw = byId('relAmount').value.trim();
        var amount = Number(raw);
        byId('relPresets').querySelectorAll('[data-rel]').forEach(function (button) {
            var on = raw !== '' && Number(button.getAttribute('data-rel')) === amount
                && button.getAttribute('data-unit') === state.relUnit
                && button.getAttribute('data-dir') === state.relDir;
            button.classList.toggle('is-on', on);
        });
    }

    function renderRelative() {
        var input = byId('relAmount');
        var error = byId('relError');
        var result = byId('relResult');
        var dir = byId('relDir');
        if (!input || !error || !result || !dir) return;
        dir.setAttribute('aria-label', t('tools.timestamp.offsetTitle'));
        syncRelPresets();
        var raw = input.value.trim();
        if (!raw) {
            setBanner(error, '', '');
            result.replaceChildren();
            return;
        }
        try {
            var ms = core.shiftRelative(state.nowMs || Date.now(), Number(raw), state.relUnit, state.relDir);
            setBanner(error, '', '');
            paintRows(result, timeRows(ms));
        } catch (err) {
            result.replaceChildren();
            setBanner(error, 'err', errorText(err));
        }
    }

    function syncPicker(text) {
        var match = String(text).trim().match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?$/);
        if (!match) return;
        byId('datePicker').value = match[1] + '-' + match[2] + '-' + match[3] + 'T' + match[4] + ':' + match[5] + ':' + (match[6] || '00');
    }

    function renderJson(mode) {
        var input = byId('jsonInput');
        var output = byId('jsonOutput');
        var banner = byId('jsonBanner');
        if (!input.value.trim()) {
            output.value = '';
            setBanner(banner, '', '');
            return;
        }
        try {
            output.value = core.formatJson(input.value, {
                indent: state.jsonIndent,
                sort: byId('jsonSort').checked,
                minify: mode === 'minify'
            });
            setBanner(banner, 'ok', t('tools.json.valid'));
        } catch (err) {
            output.value = '';
            setBanner(banner, 'err', errorText(err));
        }
    }

    function loadYamlDocs(text) {
        if (!window.jsyaml || !jsyaml.loadAll) {
            var missing = new Error('yaml');
            missing.code = 'yaml-missing';
            throw missing;
        }
        var docs = [];
        jsyaml.loadAll(text, function (doc) { docs.push(doc); });
        return docs;
    }

    function yamlMessage(err) {
        if (err && err.mark) {
            return {
                message: tf('tools.yaml.errorAt', {
                    line: err.mark.line + 1,
                    column: err.mark.column + 1,
                    message: err.reason || err.message
                }),
                snippet: err.mark.snippet || ''
            };
        }
        return { message: errorText(err), snippet: '' };
    }

    function setYamlBanner(kind, message, snippet) {
        var el = byId('yamlBanner');
        el.replaceChildren();
        if (!message) {
            el.hidden = true;
            el.className = 'tk-banner';
            return;
        }
        el.hidden = false;
        el.className = 'tk-banner ' + kind;
        el.append(document.createTextNode(message));
        if (snippet) {
            var pre = document.createElement('pre');
            pre.className = 'tk-snippet';
            pre.textContent = snippet;
            el.append(pre);
        }
    }

    function renderYamlStatus() {
        var text = byId('yamlInput').value;
        if (!text.trim()) {
            setYamlBanner('', '', '');
            return null;
        }
        try {
            var docs = loadYamlDocs(text);
            if (!docs.length || (docs.length === 1 && typeof docs[0] === 'undefined')) {
                setYamlBanner('info', t('tools.yaml.emptyDoc'), '');
            } else if (docs.length > 1) {
                setYamlBanner('ok', tf('tools.yaml.docs', { count: docs.length }), '');
            } else {
                setYamlBanner('ok', t('tools.yaml.valid'), '');
            }
            return docs;
        } catch (err) {
            var info = yamlMessage(err);
            setYamlBanner('err', info.message, info.snippet);
            return null;
        }
    }

    function dumpYaml(docs) {
        var parts = docs.map(function (doc) {
            return jsyaml.dump(doc, { indent: 2, lineWidth: 100, noRefs: true }).replace(/\n$/, '');
        });
        return parts.join('\n---\n') + (parts.length ? '\n' : '');
    }

    function runYaml(mode) {
        var input = byId('yamlInput').value;
        var output = byId('yamlOutput');
        if (mode === 'fromJson') {
            try {
                var value = JSON.parse(input);
                output.value = jsyaml.dump(value, { indent: 2, lineWidth: 100, noRefs: true });
                setYamlBanner('ok', t('tools.yaml.valid'), '');
            } catch (err) {
                output.value = '';
                setYamlBanner('err', errorText({ code: 'invalid-json', detail: err.message }), '');
            }
            return;
        }
        var docs = renderYamlStatus();
        if (!docs) {
            output.value = '';
            return;
        }
        if (mode === 'json') {
            var jsonValue = docs.length === 1 ? docs[0] : docs;
            output.value = typeof jsonValue === 'undefined' ? '' : JSON.stringify(jsonValue, null, 2);
            return;
        }
        if (mode === 'pretty') output.value = dumpYaml(docs);
    }

    function presentHash(hex) {
        if (!hex) return '';
        return byId('md5Upper').checked ? hex.toUpperCase() : hex.toLowerCase();
    }

    function hashRows(target, prefix, md5hex, shahex) {
        target.replaceChildren();
        [
            { label: 'MD5', value: presentHash(md5hex) },
            { label: t('tools.md5.sha'), value: presentHash(shahex) }
        ].forEach(function (row) {
            if (!row.value) return;
            var line = document.createElement('div');
            line.className = 'tk-hash-row';
            var label = document.createElement('span');
            label.textContent = prefix ? prefix + ' ' + row.label : row.label;
            var code = document.createElement('code');
            code.textContent = row.value;
            var button = document.createElement('button');
            button.type = 'button';
            button.className = 'tk-btn tiny';
            button.textContent = t('tools.copy');
            button.addEventListener('click', function () { copyText(row.value); });
            line.append(label, code, button);
            target.append(line);
        });
    }

    function sha256(bytes) {
        if (!window.crypto || !crypto.subtle) return Promise.resolve('');
        return crypto.subtle.digest('SHA-256', bytes).then(function (digest) {
            return core.bytesToHex(new Uint8Array(digest));
        }).catch(function () { return ''; });
    }

    function renderMd5Text() {
        var text = byId('md5Text').value;
        var bytes = new TextEncoder().encode(text);
        var md5hex = core.md5(bytes);
        hashRows(byId('md5TextHashes'), t('tools.md5.text'), md5hex, '');
        sha256(bytes).then(function (hex) {
            if (byId('md5Text').value !== text) return;
            hashRows(byId('md5TextHashes'), t('tools.md5.text'), md5hex, hex);
        });
    }

    function formatSize(bytes) {
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
        return (bytes / 1048576).toFixed(1) + ' MB';
    }

    function renderFileHashes() {
        var banner = byId('md5FileBanner');
        var target = byId('md5FileHashes');
        if (!state.file) {
            setBanner(banner, '', '');
            target.replaceChildren();
            return;
        }
        setBanner(banner, 'info', tf('tools.md5.fileMeta', { name: state.file.name, size: formatSize(state.file.size) }));
        hashRows(target, t('tools.md5.file'), state.file.md5, state.file.sha256);
    }

    function hashFile(file) {
        setBanner(byId('md5FileBanner'), 'info', t('tools.md5.working'));
        file.arrayBuffer().then(function (buffer) {
            var bytes = new Uint8Array(buffer);
            var md5hex = core.md5(bytes);
            state.file = { name: file.name, size: file.size, md5: md5hex, sha256: '' };
            renderFileHashes();
            return sha256(bytes);
        }).then(function (hex) {
            if (!state.file || state.file.name !== file.name || state.file.size !== file.size) return;
            state.file.sha256 = hex || '';
            renderFileHashes();
        }).catch(function () {
            setBanner(byId('md5FileBanner'), 'err', t('tools.errors.generic'));
        });
    }

    function renderCodec() {
        var input = byId('codecIn');
        var output = byId('codecOut');
        var banner = byId('codecBanner');
        if (!input.value.trim()) {
            output.value = '';
            setBanner(banner, '', '');
            return;
        }
        try {
            output.value = core.transcode(input.value, byId('codecFrom').value, byId('codecTo').value, {
                upper: byId('hexUpper').checked,
                spaced: byId('hexSpace').checked
            });
            setBanner(banner, '', '');
        } catch (err) {
            output.value = '';
            setBanner(banner, 'err', errorText(err));
        }
    }

    function escapeHtml(value) {
        return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    function highlightJson(value) {
        var json = JSON.stringify(value, null, 2);
        var re = /("(?:\\u[a-fA-F0-9]{4}|\\[^u]|[^\\"])*"(?:\s*:)?|\b(?:true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?)/g;
        var html = '';
        var last = 0;
        var match;
        while ((match = re.exec(json))) {
            html += escapeHtml(json.slice(last, match.index));
            var token = match[0];
            var cls = 'tok-num';
            if (token.charAt(0) === '"') cls = /:\s*$/.test(token) ? 'tok-key' : 'tok-str';
            else if (token === 'true' || token === 'false' || token === 'null') cls = 'tok-bool';
            html += '<span class="' + cls + '">' + escapeHtml(token) + '</span>';
            last = match.index + token.length;
        }
        html += escapeHtml(json.slice(last));
        return html;
    }

    function claimTime(value) {
        if (typeof value === 'number' && Number.isFinite(value)) return value * 1000;
        if (typeof value === 'string' && /^-?\d+$/.test(value)) return Number(value) * 1000;
        return null;
    }

    function renderJwt() {
        var input = byId('jwtInput').value;
        var banner = byId('jwtBanner');
        var preview = byId('jwtPreview');
        if (!input.trim()) {
            state.jwt = null;
            setBanner(banner, '', '');
            preview.hidden = true;
            preview.textContent = '';
            byId('jwtHeader').textContent = '';
            byId('jwtPayload').textContent = '';
            byId('jwtSignature').textContent = '';
            byId('jwtClaims').replaceChildren();
            return;
        }
        try {
            var decoded = core.decodeJwt(input);
            state.jwt = decoded;
            setBanner(banner, '', '');
            var parts = decoded.token.split('.');
            preview.hidden = false;
            preview.replaceChildren();
            ['jwt-h', 'jwt-p', 'jwt-s'].forEach(function (cls, index) {
                if (index) preview.append(document.createTextNode('.'));
                var span = document.createElement('span');
                span.className = cls;
                span.textContent = parts[index] || '';
                preview.append(span);
            });
            byId('jwtHeader').innerHTML = highlightJson(decoded.header);
            byId('jwtPayload').innerHTML = highlightJson(decoded.payload);
            byId('jwtSignature').textContent = decoded.signature || '—';
            renderClaims(decoded.payload);
        } catch (err) {
            state.jwt = null;
            preview.hidden = true;
            byId('jwtHeader').textContent = '';
            byId('jwtPayload').textContent = '';
            byId('jwtSignature').textContent = '';
            byId('jwtClaims').replaceChildren();
            setBanner(banner, 'err', errorText(err));
        }
    }

    function renderClaims(payload) {
        var box = byId('jwtClaims');
        box.replaceChildren();
        var specs = [
            ['exp', 'tools.jwt.claimExp', 'exp'],
            ['nbf', 'tools.jwt.claimNbf', 'nbf'],
            ['iat', 'tools.jwt.claimIat', 'iat']
        ];
        specs.forEach(function (spec) {
            var ms = claimTime(payload[spec[0]]);
            if (ms == null) return;
            var date = new Date(ms);
            var line = document.createElement('div');
            line.className = 'tk-claim';
            var name = document.createElement('b');
            name.textContent = t(spec[1]);
            var text = document.createElement('span');
            text.textContent = formatLocal(date) + ' · ' + formatUtc(date) + ' · ' + relativeText(ms, Date.now());
            var pill = document.createElement('em');
            pill.className = 'tk-pill';
            var now = Date.now();
            if (spec[2] === 'exp') {
                pill.classList.add(ms < now ? 'bad' : 'ok');
                pill.textContent = ms < now ? t('tools.jwt.expired') : t('tools.jwt.valid');
            } else if (spec[2] === 'nbf') {
                pill.classList.add(ms > now ? 'wait' : 'ok');
                pill.textContent = ms > now ? t('tools.jwt.notYet') : t('tools.jwt.valid');
            } else {
                pill.classList.add('ok');
                pill.textContent = t('tools.jwt.valid');
            }
            line.append(name, text, pill);
            box.append(line);
        });
    }

    function paintVerify() {
        var banner = byId('jwtVerifyBanner');
        if (!state.jwtVerify) {
            setBanner(banner, '', '');
            return;
        }
        if (state.jwtVerify === 'ok') setBanner(banner, 'ok', t('tools.jwt.verified'));
        else if (state.jwtVerify === 'bad') setBanner(banner, 'err', t('tools.jwt.invalidSig'));
        else setBanner(banner, 'err', state.jwtVerify);
    }

    function verifyJwt() {
        if (!state.jwt) {
            renderJwt();
        }
        if (!state.jwt) return;
        core.verifyJwtHmac(state.jwt, byId('jwtSecret').value).then(function (ok) {
            state.jwtVerify = ok ? 'ok' : 'bad';
            paintVerify();
        }).catch(function (err) {
            state.jwtVerify = errorText(err);
            paintVerify();
        });
    }

    function loadJwtSample(token) {
        byId('jwtInput').value = token;
        if (!byId('jwtSecret').value) byId('jwtSecret').value = 'secret';
        state.jwtVerify = null;
        paintVerify();
        renderJwt();
    }

    function prettyUrlPath(path) {
        try { return decodeURI(path); } catch (e) { return path; }
    }

    function renderUrl() {
        var input = byId('urlIn');
        var output = byId('urlOut');
        var parts = byId('urlParts');
        if (!input || !output) return;
        parts.replaceChildren();
        if (!input.value) {
            output.value = '';
            setBanner(byId('urlBanner'), '', '');
            return;
        }
        try {
            output.value = core.transformUrl(input.value, state.urlMode);
            setBanner(byId('urlBanner'), '', '');
        } catch (err) {
            output.value = '';
            setBanner(byId('urlBanner'), 'err', errorText(err));
        }
        var info = core.parseUrlInfo(input.value);
        if (!info || (!info.protocol && !info.host && !info.pathname && !info.params.length)) return;
        var table = document.createElement('table');
        table.className = 'tk-url-table';
        function addRow(label, value) {
            if (!value) return;
            var tr = document.createElement('tr');
            var th = document.createElement('th');
            th.textContent = label;
            var td = document.createElement('td');
            td.textContent = value;
            tr.append(th, td);
            table.append(tr);
        }
        addRow(t('tools.url.protocol'), info.protocol);
        addRow(t('tools.url.host'), info.host);
        addRow(t('tools.url.path'), prettyUrlPath(info.pathname));
        info.params.forEach(function (param, index) {
            addRow(index === 0 ? t('tools.url.params') : '', param.key + ' = ' + param.value);
        });
        if (table.childNodes.length) parts.append(table);
    }

    function makeUuid() {
        if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
        var bytes = new Uint8Array(16);
        crypto.getRandomValues(bytes);
        bytes[6] = (bytes[6] & 15) | 64;
        bytes[8] = (bytes[8] & 63) | 128;
        var hex = core.bytesToHex(bytes);
        return hex.slice(0, 8) + '-' + hex.slice(8, 12) + '-' + hex.slice(12, 16) + '-' + hex.slice(16, 20) + '-' + hex.slice(20);
    }

    function renderUuids(count) {
        var lines = [];
        for (var i = 0; i < count; i++) lines.push(makeUuid());
        byId('uuidOut').textContent = lines.join('\n');
    }

    function regexFlagString() {
        return (state.regexFlags.i ? 'i' : '') + (state.regexFlags.m ? 'm' : '');
    }

    function renderRegex() {
        var patternEl = byId('regexPattern');
        var textEl = byId('regexText');
        var result = byId('regexResult');
        var count = byId('regexCount');
        if (!patternEl || !result) return;
        result.replaceChildren();
        if (!patternEl.value) {
            setBanner(byId('regexBanner'), '', '');
            count.textContent = '';
            return;
        }
        try {
            var matches = core.testRegex(patternEl.value, regexFlagString(), textEl.value);
            setBanner(byId('regexBanner'), '', '');
            count.textContent = tf('tools.regex.count', { count: matches.length });
            var text = textEl.value;
            var cursor = 0;
            matches.forEach(function (match) {
                result.append(document.createTextNode(text.slice(cursor, match.index)));
                var mark = document.createElement('mark');
                mark.className = 'tk-regex-hit';
                mark.textContent = match.value;
                result.append(mark);
                cursor = match.index + match.value.length;
            });
            result.append(document.createTextNode(text.slice(cursor)));
        } catch (err) {
            count.textContent = '';
            setBanner(byId('regexBanner'), 'err', errorText(err));
        }
    }

    function diffOptions() {
        return {
            ignoreWhitespace: !!(byId('diffIgnoreWs') && byId('diffIgnoreWs').checked),
            ignoreCase: !!(byId('diffIgnoreCase') && byId('diffIgnoreCase').checked),
            ignoreBlankLines: !!(byId('diffIgnoreBlank') && byId('diffIgnoreBlank').checked)
        };
    }

    function currentDiff() {
        return core.diffLines(byId('diffLeft').value, byId('diffRight').value, diffOptions());
    }

    function appendDiffNo(parent, value) {
        var no = document.createElement('span');
        no.className = 'tk-diff-no';
        no.textContent = value == null ? '' : String(value);
        parent.append(no);
    }

    function appendDiffCode(parent, text, parts) {
        var code = document.createElement('code');
        if (parts && parts.length) {
            parts.forEach(function (part) {
                if (part.type === 'same') {
                    code.append(document.createTextNode(part.text));
                    return;
                }
                var chunk = document.createElement('span');
                chunk.className = 'tk-diff-chunk is-' + part.type;
                chunk.textContent = part.text;
                code.append(chunk);
            });
        } else {
            code.textContent = text === '' ? ' ' : text;
        }
        parent.append(code);
    }

    function markDiffBlocks(result, blocks) {
        var rows = result.querySelectorAll('[data-diff-row]');
        blocks.forEach(function (block, blockIndex) {
            for (var i = block.start; i <= block.end; i++) {
                if (!rows[i]) continue;
                rows[i].setAttribute('data-diff-block', String(blockIndex));
                rows[i].classList.add('is-block');
                if (blockIndex === state.diffIndex) rows[i].classList.add('is-current');
            }
        });
    }

    function renderDiffMap(blocks, total) {
        var map = byId('diffMap');
        if (!map) return;
        map.replaceChildren();
        if (!blocks.length || !total) {
            map.hidden = true;
            return;
        }
        map.hidden = false;
        blocks.forEach(function (block, index) {
            var mark = document.createElement('button');
            mark.type = 'button';
            mark.className = 'tk-diff-map-mark' + (index === state.diffIndex ? ' is-current' : '');
            mark.style.top = ((block.start / total) * 100) + '%';
            mark.style.height = Math.max(4, ((block.end - block.start + 1) / total) * 100) + '%';
            mark.setAttribute('aria-label', String(index + 1));
            mark.addEventListener('click', function () {
                state.diffIndex = index;
                focusDiffBlock();
            });
            map.append(mark);
        });
    }

    function updateDiffNav() {
        var indexEl = byId('diffIndex');
        var total = state.diffBlocks.length;
        if (indexEl) {
            indexEl.textContent = total ? tf('tools.diff.index', { current: state.diffIndex + 1, total: total }) : t('tools.diff.none');
        }
        if (byId('diffPrev')) byId('diffPrev').disabled = total < 2;
        if (byId('diffNext')) byId('diffNext').disabled = total < 2;
    }

    function focusDiffBlock() {
        var result = byId('diffResult');
        if (!result) return;
        result.querySelectorAll('.is-current').forEach(function (row) {
            row.classList.remove('is-current');
        });
        var current = result.querySelector('[data-diff-block="' + state.diffIndex + '"]');
        result.querySelectorAll('[data-diff-block="' + state.diffIndex + '"]').forEach(function (row) {
            row.classList.add('is-current');
        });
        if (current && current.scrollIntoView) current.scrollIntoView({ block: 'center', inline: 'nearest' });
        renderDiffMap(state.diffBlocks, result.querySelectorAll('[data-diff-row]').length);
        updateDiffNav();
    }

    function moveDiff(step) {
        var total = state.diffBlocks.length;
        if (!total) return;
        state.diffIndex = (state.diffIndex + step + total) % total;
        focusDiffBlock();
    }

    function renderUnifiedDiff(result, diff) {
        var paired = core.pairDiffRows(diff.rows, diffOptions());
        var rows = [];
        paired.forEach(function (row) {
            if (row.type === 'same') {
                rows.push({ type: 'same', mark: ' ', leftNo: row.leftNo, rightNo: row.rightNo, text: row.leftText, parts: null });
                return;
            }
            if (row.leftNo != null) {
                rows.push({ type: 'remove', mark: '-', leftNo: row.leftNo, rightNo: null, text: row.leftText, parts: row.leftParts });
            }
            if (row.rightNo != null) {
                rows.push({ type: 'add', mark: '+', leftNo: null, rightNo: row.rightNo, text: row.rightText, parts: row.rightParts });
            }
        });
        rows.forEach(function (row, index) {
            var line = document.createElement('div');
            line.className = 'tk-diff-line is-' + row.type;
            line.setAttribute('data-diff-row', String(index));
            appendDiffNo(line, row.leftNo);
            appendDiffNo(line, row.rightNo);
            var mark = document.createElement('span');
            mark.className = 'tk-diff-mark';
            mark.textContent = row.mark;
            line.append(mark);
            appendDiffCode(line, row.text, row.parts);
            result.append(line);
        });
        return rows;
    }

    function renderSplitDiff(result, diff) {
        var paired = core.pairDiffRows(diff.rows, diffOptions());
        paired.forEach(function (row, index) {
            var line = document.createElement('div');
            line.className = 'tk-diff-split-row';
            line.setAttribute('data-diff-row', String(index));
            var left = document.createElement('div');
            left.className = 'tk-diff-pane ' + (row.type === 'same' ? 'is-same' : row.leftNo == null ? 'is-empty' : 'is-remove');
            appendDiffNo(left, row.leftNo);
            appendDiffCode(left, row.leftNo == null ? '' : row.leftText, row.leftNo == null ? null : row.leftParts);
            var right = document.createElement('div');
            right.className = 'tk-diff-pane ' + (row.type === 'same' ? 'is-same' : row.rightNo == null ? 'is-empty' : 'is-add');
            appendDiffNo(right, row.rightNo);
            appendDiffCode(right, row.rightNo == null ? '' : row.rightText, row.rightNo == null ? null : row.rightParts);
            line.append(left, right);
            result.append(line);
        });
        return paired;
    }

    function syncDiffHeads() {
        var heads = byId('diffHeads');
        var leftHead = byId('diffPaneLeftHead');
        var rightHead = byId('diffPaneRightHead');
        var left = byId('diffLeft');
        var right = byId('diffRight');
        if (!heads || !leftHead || !rightHead || !left || !right) return;
        var hasText = !!(left.value || right.value);
        heads.hidden = !hasText;
        heads.classList.toggle('is-unified', state.diffView !== 'split');
        if (state.diffView === 'split') {
            leftHead.textContent = state.diffLeftName || 'original';
            rightHead.hidden = false;
            rightHead.textContent = state.diffRightName || 'modified';
        } else {
            leftHead.textContent = (state.diffLeftName || 'original') + ' · ' + (state.diffRightName || 'modified');
            rightHead.hidden = true;
        }
        leftHead.title = leftHead.textContent;
        rightHead.title = rightHead.textContent;
    }

    function renderDiff() {
        var left = byId('diffLeft');
        var right = byId('diffRight');
        var result = byId('diffResult');
        if (!left || !right || !result) return;
        result.replaceChildren();
        result.classList.toggle('is-split', state.diffView === 'split');
        state.diffBlocks = [];
        syncDiffHeads();
        if (!left.value && !right.value) {
            setBanner(byId('diffBanner'), '', '');
            renderDiffMap([], 0);
            updateDiffNav();
            return;
        }
        try {
            var diff = currentDiff();
            var summary = diff.added === 0 && diff.removed === 0
                ? t('tools.diff.same')
                : tf('tools.diff.summary', { added: diff.added, removed: diff.removed });
            setBanner(byId('diffBanner'), diff.added === 0 && diff.removed === 0 ? 'ok' : 'info', summary);
            var viewRows = state.diffView === 'split' ? renderSplitDiff(result, diff) : renderUnifiedDiff(result, diff);
            state.diffBlocks = core.collectDiffBlocks(viewRows);
            if (state.diffIndex >= state.diffBlocks.length) state.diffIndex = 0;
            markDiffBlocks(result, state.diffBlocks);
            renderDiffMap(state.diffBlocks, viewRows.length);
            updateDiffNav();
            syncDiffPaneScroll(result);
        } catch (err) {
            setBanner(byId('diffBanner'), 'err', errorText(err));
            renderDiffMap([], 0);
            updateDiffNav();
        }
    }

    function syncDiffPaneScroll(result) {
        if (!result || result.dataset.scrollBound === '1') return;
        result.dataset.scrollBound = '1';
        result.addEventListener('scroll', function (event) {
            var code = event.target;
            if (!code || code.tagName !== 'CODE' || !code.parentElement || !code.parentElement.classList.contains('tk-diff-pane')) return;
            var scroller = code.tagName === 'CODE' ? code : code.querySelector('code');
            if (!scroller || state.diffScrollSync) return;
            state.diffScrollSync = true;
            var left = scroller.scrollLeft;
            result.querySelectorAll('.tk-diff-pane code').forEach(function (other) {
                if (other !== scroller) other.scrollLeft = left;
            });
            state.diffScrollSync = false;
        }, true);
    }

    function applyDiffZoom(zoom) {
        state.diffZoom = core.clampDiffZoom(zoom);
        var result = byId('diffResult');
        if (result) result.style.setProperty('--diff-zoom', String(state.diffZoom / 100));
        var label = byId('diffZoomValue');
        if (label) label.textContent = state.diffZoom + '%';
        try { localStorage.setItem('diffZoom', String(state.diffZoom)); } catch (err) {}
    }

    function applyDiffWrap(on) {
        state.diffWrap = !!on;
        var result = byId('diffResult');
        if (result) result.classList.toggle('is-wrap', state.diffWrap);
        var box = byId('diffWrap');
        if (box) box.checked = state.diffWrap;
    }

    function filterTools() {
        var input = byId('toolSearch');
        var query = input ? input.value : '';
        var shown = 0;
        document.querySelectorAll('.tk-tab').forEach(function (tab) {
            var label = tab.querySelector('strong');
            var hint = tab.querySelector('small');
            var match = core.toolMatchesQuery(label ? label.textContent : '', hint ? hint.textContent : '', query);
            tab.hidden = !match;
            if (match) shown += 1;
        });
        document.querySelectorAll('.tk-nav-group').forEach(function (group) {
            group.hidden = !group.querySelector('.tk-tab:not([hidden])');
        });
        var empty = byId('toolSearchEmpty');
        if (empty) empty.hidden = shown !== 0;
    }

    function setDiffFileLabel(side, file) {
        var label = byId(side === 'left' ? 'diffLeftFile' : 'diffRightFile');
        if (!label) return;
        if (side === 'left') state.diffLeftFile = file || null;
        else state.diffRightFile = file || null;
        if (!file) {
            label.textContent = t('tools.diff.dropHint');
            return;
        }
        label.textContent = tf('tools.diff.fileMeta', { name: file.name, size: formatSize(file.size) });
    }

    function looksLikeText(bytes) {
        var limit = Math.min(bytes.length, 800);
        for (var i = 0; i < limit; i++) {
            if (bytes[i] === 0) return false;
        }
        return true;
    }

    function loadDiffFile(side, file) {
        if (!file) return;
        if (file.size > DIFF_FILE_LIMIT) {
            setBanner(byId('diffBanner'), 'err', t('tools.errors.file-too-large'));
            return;
        }
        file.arrayBuffer().then(function (buffer) {
            var bytes = new Uint8Array(buffer);
            if (!looksLikeText(bytes)) {
                setBanner(byId('diffBanner'), 'err', t('tools.errors.not-text'));
                return;
            }
            var text;
            try {
                text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
            } catch (e) {
                setBanner(byId('diffBanner'), 'err', t('tools.errors.invalid-utf8'));
                return;
            }
            if (side === 'left') {
                byId('diffLeft').value = text;
                state.diffLeftName = file.name || 'original';
            } else {
                byId('diffRight').value = text;
                state.diffRightName = file.name || 'modified';
            }
            setDiffFileLabel(side, file);
            renderDiff();
        }).catch(function () {
            setBanner(byId('diffBanner'), 'err', t('tools.errors.generic'));
        });
    }

    function bindDiffDrop(dropId, inputId, side) {
        var drop = byId(dropId);
        var input = byId(inputId);
        if (!drop || !input) return;
        drop.addEventListener('click', function () { input.click(); });
        drop.addEventListener('keydown', function (event) {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                input.click();
            }
        });
        input.addEventListener('change', function () {
            if (input.files && input.files[0]) loadDiffFile(side, input.files[0]);
        });
        ['dragenter', 'dragover'].forEach(function (name) {
            drop.addEventListener(name, function (event) {
                event.preventDefault();
                drop.classList.add('is-drag');
            });
        });
        drop.addEventListener('dragleave', function () { drop.classList.remove('is-drag'); });
        drop.addEventListener('drop', function (event) {
            event.preventDefault();
            drop.classList.remove('is-drag');
            var file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
            if (file) loadDiffFile(side, file);
        });
    }

    function renderLetters() {
        var input = byId('lettersIn');
        var banner = byId('lettersBanner');
        var result = byId('lettersResult');
        if (!input || !input.value.trim()) {
            setBanner(banner, '', '');
            result.replaceChildren();
            return;
        }
        try {
            var values = core.convertLetterCase(input.value);
            setBanner(banner, '', '');
            fillResult(result, [
                { label: t('tools.letters.upper'), value: values.upper },
                { label: t('tools.letters.lower'), value: values.lower },
                { label: t('tools.letters.title'), value: values.title },
                { label: t('tools.letters.sentence'), value: values.sentence }
            ]);
        } catch (err) {
            result.replaceChildren();
            setBanner(banner, 'err', errorText(err));
        }
    }

    function renderCase() {
        var input = byId('caseIn');
        var result = byId('caseResult');
        if (!input || !result) return;
        if (!input.value.trim()) {
            setBanner(byId('caseBanner'), '', '');
            result.replaceChildren();
            return;
        }
        try {
            var values = core.convertCase(input.value);
            setBanner(byId('caseBanner'), '', '');
            fillResult(result, [
                { label: t('tools.case.camel'), value: values.camel },
                { label: t('tools.case.pascal'), value: values.pascal },
                { label: t('tools.case.snake'), value: values.snake },
                { label: t('tools.case.kebab'), value: values.kebab },
                { label: t('tools.case.constant'), value: values.constant }
            ]);
        } catch (err) {
            result.replaceChildren();
            setBanner(byId('caseBanner'), 'err', errorText(err));
        }
    }

    function renderRadix() {
        var input = byId('radixIn');
        var result = byId('radixResult');
        if (!input || !result) return;
        if (!input.value.trim()) {
            setBanner(byId('radixBanner'), '', '');
            result.replaceChildren();
            return;
        }
        try {
            var values = core.convertRadix(input.value, state.radixBase);
            setBanner(byId('radixBanner'), '', '');
            fillResult(result, [
                { label: t('tools.radix.bin'), value: values.bin },
                { label: t('tools.radix.oct'), value: values.oct },
                { label: t('tools.radix.dec'), value: values.dec },
                { label: t('tools.radix.hex'), value: values.hex }
            ]);
        } catch (err) {
            result.replaceChildren();
            setBanner(byId('radixBanner'), 'err', errorText(err));
        }
    }

    function debounce(fn, ms) {
        var timer = 0;
        return function () {
            var args = arguments;
            clearTimeout(timer);
            timer = setTimeout(function () { fn.apply(null, args); }, ms);
        };
    }

    function bind() {
        document.querySelectorAll('[data-tool]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                selectTool(btn.getAttribute('data-tool'));
            });
        });
        window.addEventListener('hashchange', function () {
            selectTool(location.hash.replace('#', ''));
        });

        byId('nowSec').addEventListener('click', function () { copyText(byId('nowSec').dataset.raw); });
        byId('copyNowSec').addEventListener('click', function () { copyText(byId('nowSec').dataset.raw); });
        byId('copyNowMs').addEventListener('click', function () { copyText(byId('nowSec').dataset.ms); });
        byId('weekNumber').addEventListener('click', function () { copyText(byId('weekNumber').dataset.raw); });
        byId('weekCopy').addEventListener('click', function () { copyText(byId('weekNumber').dataset.raw); });
        byId('weekCopyIso').addEventListener('click', function () { copyText(byId('weekNumber').dataset.iso); });
        byId('weekDate').addEventListener('input', renderWeek);
        byId('weekToday').addEventListener('click', function () {
            byId('weekDate').value = '';
            renderWeek();
        });
        document.body.addEventListener('click', function (event) {
            var button = event.target.closest('[data-copy-from]');
            if (!button) return;
            var node = byId(button.getAttribute('data-copy-from'));
            if (node) copyText(node.value != null && (node.tagName === 'TEXTAREA' || node.tagName === 'INPUT') ? node.value : node.textContent);
        });

        byId('tsUnits').addEventListener('click', function (event) {
            var button = event.target.closest('[data-unit]');
            if (!button) return;
            state.tsUnit = button.getAttribute('data-unit');
            byId('tsUnits').querySelectorAll('[data-unit]').forEach(function (el) {
                el.classList.toggle('is-on', el === button);
            });
            renderTimestamp();
        });
        byId('tsInput').addEventListener('input', debounce(renderTimestamp, 80));
        byId('dateInput').addEventListener('input', debounce(function () {
            syncPicker(byId('dateInput').value);
            renderDate();
        }, 80));
        byId('datePicker').addEventListener('input', function () {
            if (!byId('datePicker').value) return;
            byId('dateInput').value = byId('datePicker').value.replace('T', ' ');
            renderDate();
        });
        byId('dateNow').addEventListener('click', function () {
            var now = new Date();
            byId('dateInput').value = formatLocal(now);
            syncPicker(byId('dateInput').value);
            renderDate();
        });
        byId('relDir').addEventListener('click', function (event) {
            var button = event.target.closest('[data-dir]');
            if (!button || !byId('relDir').contains(button)) return;
            state.relDir = button.getAttribute('data-dir');
            byId('relDir').querySelectorAll('[data-dir]').forEach(function (el) {
                el.classList.toggle('is-on', el === button);
            });
            renderRelative();
        });
        byId('relAmount').addEventListener('input', renderRelative);
        byId('relUnit').addEventListener('change', function () {
            state.relUnit = byId('relUnit').value;
            renderRelative();
        });
        byId('relPresets').addEventListener('click', function (event) {
            var button = event.target.closest('[data-rel]');
            if (!button) return;
            state.relDir = button.getAttribute('data-dir');
            state.relUnit = button.getAttribute('data-unit');
            byId('relAmount').value = button.getAttribute('data-rel');
            byId('relUnit').value = state.relUnit;
            byId('relDir').querySelectorAll('[data-dir]').forEach(function (el) {
                el.classList.toggle('is-on', el.getAttribute('data-dir') === state.relDir);
            });
            renderRelative();
        });

        byId('jsonFormat').addEventListener('click', function () { renderJson('format'); });
        byId('jsonMinify').addEventListener('click', function () { renderJson('minify'); });
        byId('jsonSort').addEventListener('change', function () { renderJson('format'); });
        byId('jsonIndent').addEventListener('click', function (event) {
            var button = event.target.closest('[data-indent]');
            if (!button) return;
            state.jsonIndent = Number(button.getAttribute('data-indent'));
            byId('jsonIndent').querySelectorAll('[data-indent]').forEach(function (el) {
                el.classList.toggle('is-on', el === button);
            });
            renderJson('format');
        });
        byId('jsonCopy').addEventListener('click', function () { copyText(byId('jsonOutput').value); });
        byId('jsonSample').addEventListener('click', function () {
            byId('jsonInput').value = JSON_SAMPLE;
            renderJson('format');
        });
        byId('jsonClear').addEventListener('click', function () {
            byId('jsonInput').value = '';
            renderJson('format');
        });
        byId('jsonInput').addEventListener('input', debounce(function () { renderJson('format'); }, 80));
        byId('jsonInput').addEventListener('keydown', function (event) {
            if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
                event.preventDefault();
                renderJson('format');
            }
        });

        byId('yamlCheck').addEventListener('click', renderYamlStatus);
        byId('yamlPretty').addEventListener('click', function () { runYaml('pretty'); });
        byId('yamlToJson').addEventListener('click', function () { runYaml('json'); });
        byId('yamlFromJson').addEventListener('click', function () { runYaml('fromJson'); });
        byId('yamlCopy').addEventListener('click', function () { copyText(byId('yamlOutput').value); });
        byId('yamlSample').addEventListener('click', function () {
            byId('yamlInput').value = YAML_SAMPLE;
            runYaml('pretty');
        });
        byId('yamlBadSample').addEventListener('click', function () {
            byId('yamlInput').value = YAML_BAD;
            byId('yamlOutput').value = '';
            renderYamlStatus();
        });
        byId('yamlClear').addEventListener('click', function () {
            byId('yamlInput').value = '';
            byId('yamlOutput').value = '';
            renderYamlStatus();
        });
        byId('yamlInput').addEventListener('input', debounce(renderYamlStatus, 150));

        byId('md5Text').addEventListener('input', debounce(renderMd5Text, 40));
        byId('md5Upper').addEventListener('change', function () {
            renderMd5Text();
            renderFileHashes();
        });
        var drop = byId('md5Drop');
        var fileInput = byId('md5File');
        drop.addEventListener('click', function () { fileInput.click(); });
        drop.addEventListener('keydown', function (event) {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                fileInput.click();
            }
        });
        fileInput.addEventListener('change', function () {
            if (fileInput.files && fileInput.files[0]) hashFile(fileInput.files[0]);
        });
        ['dragenter', 'dragover'].forEach(function (name) {
            drop.addEventListener(name, function (event) {
                event.preventDefault();
                drop.classList.add('is-drag');
            });
        });
        drop.addEventListener('dragleave', function () { drop.classList.remove('is-drag'); });
        drop.addEventListener('drop', function (event) {
            event.preventDefault();
            drop.classList.remove('is-drag');
            var file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
            if (file) hashFile(file);
        });

        byId('codecFrom').addEventListener('change', renderCodec);
        byId('codecTo').addEventListener('change', renderCodec);
        byId('hexUpper').addEventListener('change', renderCodec);
        byId('hexSpace').addEventListener('change', renderCodec);
        byId('codecIn').addEventListener('input', debounce(renderCodec, 60));
        byId('codecCopy').addEventListener('click', function () { copyText(byId('codecOut').value); });
        byId('codecSwap').addEventListener('click', function () {
            var from = byId('codecFrom');
            var to = byId('codecTo');
            var current = from.value;
            from.value = to.value;
            to.value = current;
            if (byId('codecOut').value) byId('codecIn').value = byId('codecOut').value;
            renderCodec();
        });
        document.querySelectorAll('[data-preset]').forEach(function (button) {
            button.addEventListener('click', function () {
                var pair = button.getAttribute('data-preset').split(':');
                byId('codecFrom').value = pair[0];
                byId('codecTo').value = pair[1];
                renderCodec();
            });
        });

        byId('jwtInput').addEventListener('input', debounce(function () {
            state.jwtVerify = null;
            paintVerify();
            renderJwt();
        }, 80));
        byId('jwtSample').addEventListener('click', function () { loadJwtSample(JWT_VALID); });
        byId('jwtExpired').addEventListener('click', function () { loadJwtSample(JWT_EXPIRED); });
        byId('jwtClear').addEventListener('click', function () {
            byId('jwtInput').value = '';
            state.jwtVerify = null;
            paintVerify();
            renderJwt();
        });
        byId('jwtCopyHeader').addEventListener('click', function () {
            copyText(state.jwt ? JSON.stringify(state.jwt.header, null, 2) : '');
        });
        byId('jwtCopyPayload').addEventListener('click', function () {
            copyText(state.jwt ? JSON.stringify(state.jwt.payload, null, 2) : '');
        });
        byId('jwtCopySig').addEventListener('click', function () {
            copyText(state.jwt ? state.jwt.signature : '');
        });
        byId('jwtVerify').addEventListener('click', verifyJwt);
        byId('urlMode').addEventListener('click', function (event) {
            var button = event.target.closest('[data-mode]');
            if (!button) return;
            state.urlMode = button.getAttribute('data-mode');
            byId('urlMode').querySelectorAll('[data-mode]').forEach(function (el) {
                el.classList.toggle('is-on', el === button);
            });
            renderUrl();
        });
        byId('urlIn').addEventListener('input', debounce(renderUrl, 80));
        byId('urlCopy').addEventListener('click', function () { copyText(byId('urlOut').value); });
        byId('urlClear').addEventListener('click', function () {
            byId('urlIn').value = '';
            renderUrl();
        });

        byId('uuidNew').addEventListener('click', function () { renderUuids(1); });
        byId('uuidMany').addEventListener('click', function () { renderUuids(5); });
        byId('uuidCopy').addEventListener('click', function () { copyText(byId('uuidOut').textContent); });

        byId('regexFlags').addEventListener('click', function (event) {
            var button = event.target.closest('[data-flag]');
            if (!button) return;
            var flag = button.getAttribute('data-flag');
            state.regexFlags[flag] = !state.regexFlags[flag];
            button.classList.toggle('is-on', state.regexFlags[flag]);
            renderRegex();
        });
        byId('regexPattern').addEventListener('input', debounce(renderRegex, 80));
        byId('regexText').addEventListener('input', debounce(renderRegex, 80));

        byId('radixFrom').addEventListener('click', function (event) {
            var button = event.target.closest('[data-base]');
            if (!button) return;
            state.radixBase = Number(button.getAttribute('data-base'));
            byId('radixFrom').querySelectorAll('[data-base]').forEach(function (el) {
                el.classList.toggle('is-on', el === button);
            });
            renderRadix();
        });
        byId('radixIn').addEventListener('input', debounce(renderRadix, 60));

        byId('diffLeft').addEventListener('input', debounce(function () {
            state.diffLeftName = 'original';
            setDiffFileLabel('left', null);
            renderDiff();
        }, 80));
        byId('diffRight').addEventListener('input', debounce(function () {
            state.diffRightName = 'modified';
            setDiffFileLabel('right', null);
            renderDiff();
        }, 80));
        byId('diffView').addEventListener('click', function (event) {
            var button = event.target.closest('[data-view]');
            if (!button) return;
            state.diffView = button.getAttribute('data-view') === 'split' ? 'split' : 'unified';
            byId('diffView').querySelectorAll('[data-view]').forEach(function (el) {
                el.classList.toggle('is-on', el === button);
            });
            renderDiff();
        });
        byId('diffIgnoreWs').addEventListener('change', renderDiff);
        byId('diffIgnoreCase').addEventListener('change', renderDiff);
        byId('diffIgnoreBlank').addEventListener('change', renderDiff);
        byId('diffWrap').addEventListener('change', function () { applyDiffWrap(byId('diffWrap').checked); });
        byId('diffZoomOut').addEventListener('click', function () { applyDiffZoom(core.stepDiffZoom(state.diffZoom, -1)); });
        byId('diffZoomIn').addEventListener('click', function () { applyDiffZoom(core.stepDiffZoom(state.diffZoom, 1)); });
        byId('diffZoomReset').addEventListener('click', function () { applyDiffZoom(100); });
        byId('diffResult').addEventListener('wheel', function (event) {
            if (!event.ctrlKey && !event.metaKey) return;
            event.preventDefault();
            applyDiffZoom(core.stepDiffZoom(state.diffZoom, event.deltaY > 0 ? -1 : 1));
        }, { passive: false });
        byId('toolSearch').addEventListener('input', filterTools);
        byId('toolSearch').addEventListener('keydown', function (event) {
            if (event.key === 'Escape') {
                byId('toolSearch').value = '';
                filterTools();
            }
        });
        var storedZoom = 100;
        try { storedZoom = core.readStoredDiffZoom(localStorage.getItem('diffZoom')); } catch (err) { storedZoom = 100; }
        applyDiffZoom(storedZoom);
        applyDiffWrap(false);
        filterTools();
        labelToolTabs();
        var storedNav = false;
        try { storedNav = core.readStoredNavCollapsed(localStorage.getItem('toolsNavCollapsed')); } catch (err) { storedNav = false; }
        state.navOpen = false;
        setDesktopNav(storedNav);
        if (isMobileNav()) {
            document.body.classList.remove('tools-nav-collapsed');
            setMobileNav(false, false);
        }
        byId('toolNavToggle').addEventListener('click', toggleToolNav);
        byId('toolNavBackdrop').addEventListener('click', function () { setMobileNav(false, true); });
        document.addEventListener('keydown', function (event) {
            if (event.key === 'Escape' && state.navOpen) setMobileNav(false, true);
        });
        window.addEventListener('resize', function () {
            if (isMobileNav()) {
                document.body.classList.remove('tools-nav-collapsed');
                setMobileNav(false, false);
            } else {
                setMobileNav(false, false);
                setDesktopNav(state.navCollapsed);
            }
        });
        byId('diffPrev').addEventListener('click', function () { moveDiff(-1); });
        byId('diffNext').addEventListener('click', function () { moveDiff(1); });
        byId('diffSwap').addEventListener('click', function () {
            var left = byId('diffLeft');
            var right = byId('diffRight');
            var leftValue = left.value;
            left.value = right.value;
            right.value = leftValue;
            var leftName = state.diffLeftName;
            state.diffLeftName = state.diffRightName;
            state.diffRightName = leftName;
            var leftFile = state.diffLeftFile;
            setDiffFileLabel('left', state.diffRightFile);
            setDiffFileLabel('right', leftFile);
            renderDiff();
        });
        byId('diffCopy').addEventListener('click', function () {
            try {
                if (!byId('diffLeft').value && !byId('diffRight').value) {
                    copyText('');
                    return;
                }
                var unified = core.formatUnifiedDiff(currentDiff(), {
                    oldName: state.diffLeftName || 'original',
                    newName: state.diffRightName || 'modified'
                });
                copyText(unified);
            } catch (err) {
                setBanner(byId('diffBanner'), 'err', errorText(err));
            }
        });
        byId('diffSample').addEventListener('click', function () {
            byId('diffLeft').value = '{\n  "name": "api",\n  "port": 8080,\n  "timeout": 30,\n  "retries": 3,\n  "debug": false,\n  "log": "info",\n  "hosts": ["localhost"]\n}';
            byId('diffRight').value = '{\n  "name": "api",\n  "port": 8080,\n  "timeout": 45,\n  "retries": 3,\n  "debug": true,\n  "log": "info",\n  "hosts": ["localhost", "127.0.0.1"]\n}';
            state.diffLeftName = 'original';
            state.diffRightName = 'modified';
            setDiffFileLabel('left', null);
            setDiffFileLabel('right', null);
            renderDiff();
        });
        byId('diffClear').addEventListener('click', function () {
            byId('diffLeft').value = '';
            byId('diffRight').value = '';
            byId('diffLeftFileInput').value = '';
            byId('diffRightFileInput').value = '';
            state.diffLeftName = 'original';
            state.diffRightName = 'modified';
            setDiffFileLabel('left', null);
            setDiffFileLabel('right', null);
            renderDiff();
        });
        bindDiffDrop('diffLeftDrop', 'diffLeftFileInput', 'left');
        bindDiffDrop('diffRightDrop', 'diffRightFileInput', 'right');
        ['diffLeft', 'diffRight'].forEach(function (id) {
            var area = byId(id);
            var side = id === 'diffLeft' ? 'left' : 'right';
            ['dragenter', 'dragover'].forEach(function (name) {
                area.addEventListener(name, function (event) {
                    event.preventDefault();
                });
            });
            area.addEventListener('drop', function (event) {
                event.preventDefault();
                var file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
                if (file) loadDiffFile(side, file);
            });
        });

        byId('lettersIn').addEventListener('input', debounce(renderLetters, 60));
        byId('lettersSample').addEventListener('click', function () {
            byId('lettersIn').value = "the quick brown fox. it's a well-known fact.";
            renderLetters();
        });
        byId('lettersClear').addEventListener('click', function () {
            byId('lettersIn').value = '';
            renderLetters();
        });

        byId('caseIn').addEventListener('input', debounce(renderCase, 60));
        byId('caseSample').addEventListener('click', function () {
            byId('caseIn').value = 'getHTTPResponseCode';
            renderCase();
        });
        byId('caseClear').addEventListener('click', function () {
            byId('caseIn').value = '';
            renderCase();
        });

        byId('jwtToggleSecret').addEventListener('click', function () {
            var input = byId('jwtSecret');
            var show = input.type === 'password';
            input.type = show ? 'text' : 'password';
            byId('jwtToggleSecret').textContent = t(show ? 'tools.jwt.hideSecret' : 'tools.jwt.showSecret');
        });

        renderNow();
        setInterval(renderNow, 1000);
        renderMd5Text();
        selectTool(location.hash.replace('#', '') || 'timestamp');
    }

    document.addEventListener('i18n:updated', function () {
        renderNow();
        renderTimestamp();
        renderDate();
        renderJson('format');
        if (byId('yamlInput')) renderYamlStatus();
        renderMd5Text();
        renderFileHashes();
        renderCodec();
        renderJwt();
        paintVerify();
        renderUrl();
        renderRegex();
        renderRadix();
        setDiffFileLabel('left', state.diffLeftFile);
        setDiffFileLabel('right', state.diffRightFile);
        renderDiff();
        filterTools();
        labelToolTabs();
        syncNavToggle();
        renderLetters();
        renderCase();
        var secretBtn = byId('jwtToggleSecret');
        if (secretBtn && byId('jwtSecret')) {
            secretBtn.textContent = t(byId('jwtSecret').type === 'password' ? 'tools.jwt.showSecret' : 'tools.jwt.hideSecret');
        }
    });

    document.addEventListener('DOMContentLoaded', bind);
})();
