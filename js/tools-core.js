/* Offline helpers for the tools page. No network. */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) {
        module.exports = factory();
    } else {
        root.ToolsCore = factory();
    }
})(typeof self !== 'undefined' ? self : this, function () {
    function fail(code, detail) {
        const err = new Error(detail || code);
        err.code = code;
        err.detail = detail || '';
        return err;
    }

    function toBytes(input) {
        if (input instanceof Uint8Array) return input;
        if (typeof input === 'string') return new TextEncoder().encode(input);
        throw fail('invalid-input');
    }

    function md5(input) {
        const bytes = toBytes(input);

        function add(a, b) {
            return (a + b) >>> 0;
        }

        function rotl(x, n) {
            return (x << n) | (x >>> (32 - n));
        }

        const s = [
            7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
            5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
            4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
            6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21
        ];
        const K = new Uint32Array(64);
        for (let i = 0; i < 64; i++) {
            K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) >>> 0;
        }

        const bitLen = bytes.length * 8;
        const padZeros = (64 - ((bytes.length + 1 + 8) % 64)) % 64;
        const total = bytes.length + 1 + padZeros + 8;
        const buf = new Uint8Array(total);
        buf.set(bytes);
        buf[bytes.length] = 0x80;
        const view = new DataView(buf.buffer);
        view.setUint32(total - 8, bitLen >>> 0, true);
        view.setUint32(total - 4, Math.floor(bitLen / 4294967296), true);

        let a0 = 0x67452301;
        let b0 = 0xefcdab89;
        let c0 = 0x98badcfe;
        let d0 = 0x10325476;

        for (let offset = 0; offset < buf.length; offset += 64) {
            const M = new Uint32Array(16);
            for (let j = 0; j < 16; j++) {
                M[j] = view.getUint32(offset + j * 4, true);
            }
            let A = a0;
            let B = b0;
            let C = c0;
            let D = d0;
            for (let i = 0; i < 64; i++) {
                let F;
                let g;
                if (i < 16) {
                    F = (B & C) | (~B & D);
                    g = i;
                } else if (i < 32) {
                    F = (D & B) | (~D & C);
                    g = (5 * i + 1) % 16;
                } else if (i < 48) {
                    F = B ^ C ^ D;
                    g = (3 * i + 5) % 16;
                } else {
                    F = C ^ (B | ~D);
                    g = (7 * i) % 16;
                }
                F = add(add(add(F >>> 0, A), K[i]), M[g]);
                A = D;
                D = C;
                C = B;
                B = add(B, rotl(F, s[i]));
            }
            a0 = add(a0, A);
            b0 = add(b0, B);
            c0 = add(c0, C);
            d0 = add(d0, D);
        }

        function wordToHex(n) {
            let hex = '';
            for (let i = 0; i < 4; i++) {
                hex += ((n >>> (i * 8)) & 0xff).toString(16).padStart(2, '0');
            }
            return hex;
        }

        return wordToHex(a0) + wordToHex(b0) + wordToHex(c0) + wordToHex(d0);
    }

    function bytesToHex(bytes, options) {
        const upper = options && options.upper;
        const spaced = options && options.spaced;
        const parts = [];
        for (let i = 0; i < bytes.length; i++) {
            parts.push(bytes[i].toString(16).padStart(2, '0'));
        }
        const hex = parts.join(spaced ? ' ' : '');
        return upper ? hex.toUpperCase() : hex;
    }

    function hexToBytes(input) {
        const hex = String(input).replace(/[\s:]/g, '');
        if (!hex) throw fail('empty');
        if (hex.length % 2 !== 0 || /[^0-9a-f]/i.test(hex)) throw fail('invalid-hex');
        const out = new Uint8Array(hex.length / 2);
        for (let i = 0; i < out.length; i++) {
            out[i] = parseInt(hex.substr(i * 2, 2), 16);
        }
        return out;
    }

    function bytesToBinaryString(bytes) {
        let bin = '';
        const chunk = 0x8000;
        for (let i = 0; i < bytes.length; i += chunk) {
            bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
        }
        return bin;
    }

    function bytesToBase64(bytes, options) {
        const url = options && options.url;
        let b64 = btoa(bytesToBinaryString(bytes));
        if (url) {
            b64 = b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
        }
        return b64;
    }

    function base64ToBytes(input, options) {
        const url = options && options.url;
        let s = String(input).replace(/\s/g, '');
        if (!s) throw fail('empty');
        if (url) s = s.replace(/-/g, '+').replace(/_/g, '/');
        if (s.length % 4 === 1 || /[^A-Za-z0-9+/=]/.test(s)) throw fail('invalid-base64');
        const pad = s.length % 4;
        if (pad) s += '='.repeat(4 - pad);
        let bin;
        try {
            bin = atob(s);
        } catch (e) {
            throw fail('invalid-base64');
        }
        const out = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
        return out;
    }

    function transcode(input, from, to, options) {
        const text = String(input);
        if (!text.trim()) throw fail('empty');
        let bytes;
        if (from === 'text') bytes = new TextEncoder().encode(text);
        else if (from === 'hex') bytes = hexToBytes(text);
        else if (from === 'base64') bytes = base64ToBytes(text, { url: false });
        else if (from === 'base64url') bytes = base64ToBytes(text, { url: true });
        else throw fail('invalid-input');

        if (to === 'text') {
            try {
                return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
            } catch (e) {
                throw fail('invalid-utf8');
            }
        }
        if (to === 'hex') return bytesToHex(bytes, options);
        if (to === 'base64') return bytesToBase64(bytes, { url: false });
        if (to === 'base64url') return bytesToBase64(bytes, { url: true });
        throw fail('invalid-input');
    }

    function decodeB64UrlString(part) {
        const bytes = base64ToBytes(part, { url: true });
        try {
            return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
        } catch (e) {
            throw fail('invalid-jwt');
        }
    }

    function decodeJwt(token) {
        let raw = String(token).trim();
        if ((raw.startsWith('"') && raw.endsWith('"')) || (raw.startsWith("'") && raw.endsWith("'"))) {
            raw = raw.slice(1, -1).trim();
        }
        raw = raw.replace(/^bearer\s+/i, '');
        if (!raw) throw fail('empty');
        const parts = raw.split('.');
        if (parts.length < 2 || parts.length > 3 || parts.some((part) => part.length === 0 && parts.indexOf(part) < 2)) {
            throw fail('invalid-jwt');
        }
        let header;
        let payload;
        try {
            header = JSON.parse(decodeB64UrlString(parts[0]));
            payload = JSON.parse(decodeB64UrlString(parts[1]));
        } catch (e) {
            if (e.code === 'invalid-base64' || e.code === 'invalid-jwt') throw fail('invalid-jwt');
            throw fail('invalid-jwt', e.message);
        }
        if (!header || typeof header !== 'object' || Array.isArray(header)) throw fail('invalid-jwt');
        if (!payload || typeof payload !== 'object' || Array.isArray(payload)) throw fail('invalid-jwt');
        return {
            header: header,
            payload: payload,
            signature: parts[2] || '',
            signingInput: parts[0] + '.' + parts[1],
            token: parts.join('.')
        };
    }

    function parseBigInt(str) {
        const neg = str.startsWith('-');
        let digits = neg ? str.slice(1) : str;
        digits = digits.replace(/^0+(?=\d)/, '');
        if (!digits) digits = '0';
        const n = BigInt(digits);
        return neg ? -n : n;
    }

    function unitFromDigits(intStr) {
        const digits = intStr.replace('-', '').replace(/^0+(?=\d)/, '') || '0';
        const len = digits === '0' ? 1 : digits.length;
        if (len <= 10) return 's';
        if (len <= 13) return 'ms';
        if (len <= 16) return 'us';
        return 'ns';
    }

    function toMillis(intStr, fracStr, unit) {
        const neg = intStr.startsWith('-');
        const whole = (neg ? intStr.slice(1) : intStr).replace(/^0+(?=\d)/, '') || '0';
        const frac = fracStr || '';
        const coeffDigits = (whole + frac).replace(/^0+(?=\d)/, '') || '0';
        const coeff = BigInt(coeffDigits);
        const scale = 10n ** BigInt(frac.length);
        const factors = {
            s: [1000n, 1n],
            ms: [1n, 1n],
            us: [1n, 1000n],
            ns: [1n, 1000000n]
        };
        const factor = factors[unit];
        if (!factor) throw fail('invalid-number');
        const numer = coeff * factor[0];
        const denom = factor[1] * scale;
        const half = denom / 2n;
        let ms = (numer + half) / denom;
        if (neg) ms = -ms;
        const limit = 8640000000000000n;
        if (ms > limit || ms < -limit) throw fail('out-of-range');
        return ms;
    }

    function formatSecondsFromMs(ms) {
        const neg = ms < 0n;
        const abs = neg ? -ms : ms;
        const sec = abs / 1000n;
        const rem = abs % 1000n;
        let body = sec.toString();
        if (rem !== 0n) {
            body += '.' + rem.toString().padStart(3, '0').replace(/0+$/, '');
        }
        return neg ? '-' + body : body;
    }

    function parseTimestamp(raw, unit) {
        const cleaned = String(raw).trim().replace(/,/g, '').replace(/\s+/g, '');
        if (!cleaned) throw fail('empty');
        const match = cleaned.match(/^(-?\d+)(?:\.(\d+))?(ns|us|µs|μs|ms|s)?$/i);
        if (!match) throw fail('invalid-number');
        const intStr = match[1];
        const fracStr = match[2] || '';
        let suffix = (match[3] || '').toLowerCase();
        if (suffix === 'µs' || suffix === 'μs') suffix = 'us';
        let resolved = unit && unit !== 'auto' ? unit : (suffix || unitFromDigits(intStr));
        const ms = toMillis(intStr, fracStr, resolved);
        const asNumber = Number(ms);
        const date = new Date(asNumber);
        if (Number.isNaN(date.getTime())) throw fail('out-of-range');
        return {
            ms: ms,
            msNumber: asNumber,
            unit: resolved,
            secondsText: formatSecondsFromMs(ms),
            millisecondsText: ms.toString()
        };
    }

    function parseDateInput(raw) {
        const s = String(raw).trim();
        if (!s) throw fail('empty');
        if (/[zZ]|[+-]\d{2}:?\d{2}$/.test(s)) {
            const iso = s.replace(' ', 'T');
            const date = new Date(iso);
            if (Number.isNaN(date.getTime())) throw fail('invalid-date');
            const ms = BigInt(date.getTime());
            return {
                ms: ms,
                msNumber: date.getTime(),
                secondsText: formatSecondsFromMs(ms),
                millisecondsText: ms.toString()
            };
        }
        const match = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
        if (!match) throw fail('invalid-date');
        const date = new Date(
            Number(match[1]),
            Number(match[2]) - 1,
            Number(match[3]),
            Number(match[4] || 0),
            Number(match[5] || 0),
            Number(match[6] || 0),
            0
        );
        if (Number.isNaN(date.getTime()) || date.getFullYear() !== Number(match[1])) throw fail('invalid-date');
        const ms = BigInt(date.getTime());
        return {
            ms: ms,
            msNumber: date.getTime(),
            secondsText: formatSecondsFromMs(ms),
            millisecondsText: ms.toString()
        };
    }

    function relativeParts(targetMs, nowMs) {
        const delta = Number(targetMs) - Number(nowMs);
        const abs = Math.abs(delta);
        const sec = Math.round(abs / 1000);
        if (sec < 5) return { key: 'now' };
        const table = [
            ['year', 31536000],
            ['month', 2592000],
            ['day', 86400],
            ['hour', 3600],
            ['minute', 60],
            ['second', 1]
        ];
        for (let i = 0; i < table.length; i++) {
            if (sec >= table[i][1] || table[i][0] === 'second') {
                return {
                    key: delta >= 0 ? 'in' : 'ago',
                    unit: table[i][0],
                    n: Math.max(1, Math.floor(sec / table[i][1]))
                };
            }
        }
        return { key: 'now' };
    }

    function shiftRelative(nowMs, amount, unit, direction) {
        if (!Number.isSafeInteger(amount) || amount < 0 || amount > 100000) throw fail('invalid-relative');
        if (direction !== 'ago' && direction !== 'in') throw fail('invalid-relative');
        const date = new Date(nowMs);
        if (Number.isNaN(date.getTime())) throw fail('out-of-range');
        const sign = direction === 'ago' ? -1 : 1;
        const day = date.getDate();
        if (unit === 'year' || unit === 'month') {
            date.setDate(1);
            date.setMonth(date.getMonth() + sign * (unit === 'year' ? amount * 12 : amount));
            const last = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
            date.setDate(Math.min(day, last));
        } else if (unit === 'week') {
            date.setDate(day + sign * amount * 7);
        } else if (unit === 'day') {
            date.setDate(day + sign * amount);
        } else if (unit === 'hour') {
            date.setHours(date.getHours() + sign * amount);
        } else if (unit === 'minute') {
            date.setMinutes(date.getMinutes() + sign * amount);
        } else if (unit === 'second') {
            date.setSeconds(date.getSeconds() + sign * amount);
        } else {
            throw fail('invalid-relative');
        }
        if (Number.isNaN(date.getTime())) throw fail('out-of-range');
        return date.getTime();
    }

    function utcDateText(date) {
        const y = date.getUTCFullYear();
        const m = String(date.getUTCMonth() + 1).padStart(2, '0');
        const d = String(date.getUTCDate()).padStart(2, '0');
        return y + '-' + m + '-' + d;
    }

    function weekOf(ms) {
        const date = new Date(ms);
        if (Number.isNaN(date.getTime())) throw fail('invalid-date');
        const year = date.getFullYear();
        const month = date.getMonth();
        const day = date.getDate();
        const utc = new Date(Date.UTC(year, month, day));
        const weekday = utc.getUTCDay() || 7;
        const thursday = new Date(utc);
        thursday.setUTCDate(utc.getUTCDate() + 4 - weekday);
        const isoYear = thursday.getUTCFullYear();
        const yearStart = new Date(Date.UTC(isoYear, 0, 1));
        const isoWeek = Math.ceil((((thursday - yearStart) / 86400000) + 1) / 7);
        const monday = new Date(utc);
        monday.setUTCDate(utc.getUTCDate() - weekday + 1);
        const sunday = new Date(monday);
        sunday.setUTCDate(monday.getUTCDate() + 6);
        return {
            isoYear: isoYear,
            isoWeek: isoWeek,
            monthWeek: Math.floor((day - 1) / 7) + 1,
            weekday: weekday,
            date: year + '-' + String(month + 1).padStart(2, '0') + '-' + String(day).padStart(2, '0'),
            monday: utcDateText(monday),
            sunday: utcDateText(sunday)
        };
    }

    function sortJson(value) {
        if (Array.isArray(value)) return value.map(sortJson);
        if (value && typeof value === 'object') {
            const out = {};
            const keys = Object.keys(value).sort();
            for (let i = 0; i < keys.length; i++) out[keys[i]] = sortJson(value[keys[i]]);
            return out;
        }
        return value;
    }

    function formatJson(text, options) {
        const raw = String(text);
        if (!raw.trim()) throw fail('empty');
        let value;
        try {
            value = JSON.parse(raw);
        } catch (e) {
            throw fail('invalid-json', e.message);
        }
        if (options && options.sort) value = sortJson(value);
        if (options && options.minify) return JSON.stringify(value);
        const indent = options && options.indent ? options.indent : 2;
        return JSON.stringify(value, null, indent);
    }

    function transformUrl(text, mode) {
        var raw = String(text);
        if (!raw) throw fail('empty');
        if (mode === 'encode') return encodeURIComponent(raw);
        if (mode === 'encode-uri') return encodeURI(raw);
        if (mode === 'decode') {
            try {
                return decodeURIComponent(raw.replace(/\+/g, ' '));
            } catch (e) {
                throw fail('invalid-url');
            }
        }
        throw fail('invalid-input');
    }

    function parseUrlInfo(text) {
        var raw = String(text).trim();
        if (!raw) return null;
        var info = { protocol: '', host: '', pathname: '', params: [] };
        var query = '';
        if (/^[a-z][a-z0-9+.-]*:/i.test(raw)) {
            var url;
            try {
                url = new URL(raw);
            } catch (e) {
                return null;
            }
            info.protocol = url.protocol;
            info.host = url.host;
            info.pathname = url.pathname;
            query = url.search.replace(/^\?/, '');
        } else if (raw.indexOf('=') >= 0) {
            var qPos = raw.indexOf('?');
            if (qPos >= 0) {
                info.pathname = raw.slice(0, qPos);
                query = raw.slice(qPos + 1);
            } else {
                query = raw.replace(/^\?/, '');
            }
        } else {
            return null;
        }
        if (!query) return info;
        query.split('&').forEach(function (part) {
            if (!part) return;
            var eq = part.indexOf('=');
            var key = eq >= 0 ? part.slice(0, eq) : part;
            var value = eq >= 0 ? part.slice(eq + 1) : '';
            try { key = decodeURIComponent(key.replace(/\+/g, ' ')); } catch (e) {}
            try { value = decodeURIComponent(value.replace(/\+/g, ' ')); } catch (e) {}
            info.params.push({ key: key, value: value });
        });
        return info;
    }

    function testRegex(pattern, flags, text) {
        if (!String(pattern)) throw fail('empty');
        var safeFlags = String(flags || '').replace(/[^gimsuy]/g, '');
        var scanFlags = safeFlags.indexOf('g') >= 0 ? safeFlags : safeFlags + 'g';
        var re;
        try {
            re = new RegExp(pattern, scanFlags);
        } catch (e) {
            throw fail('invalid-regex', e.message);
        }
        var matches = [];
        var found;
        var guard = 0;
        while ((found = re.exec(String(text))) && guard < 200) {
            matches.push({
                index: found.index,
                value: found[0],
                groups: found.slice(1)
            });
            if (found[0] === '') re.lastIndex += 1;
            guard += 1;
        }
        return matches;
    }

    function convertRadix(text, fromBase) {
        var raw = String(text).trim().replace(/[\s_]/g, '');
        if (!raw) throw fail('empty');
        var neg = raw.charAt(0) === '-';
        if (neg || raw.charAt(0) === '+') raw = raw.slice(1);
        var base = Number(fromBase);
        if (base === 16 && /^0x/i.test(raw)) raw = raw.slice(2);
        if (base === 2 && /^0b/i.test(raw)) raw = raw.slice(2);
        if (base === 8 && /^0o/i.test(raw)) raw = raw.slice(2);
        if (!raw || !/^[0-9a-z]+$/i.test(raw)) throw fail('invalid-number');
        var digits = '0123456789abcdefghijklmnopqrstuvwxyz';
        for (var i = 0; i < raw.length; i++) {
            if (digits.indexOf(raw.charAt(i).toLowerCase()) >= base) throw fail('invalid-number');
        }
        var value;
        try {
            if (base === 16) value = BigInt('0x' + raw);
            else if (base === 2) value = BigInt('0b' + raw);
            else if (base === 8) value = BigInt('0o' + raw);
            else if (base === 10) value = BigInt(raw);
            else throw fail('invalid-number');
        } catch (e) {
            throw fail('invalid-number');
        }
        if (neg) value = -value;
        function write(baseOut) {
            var n = value < 0n ? -value : value;
            if (n === 0n) return value < 0n ? '-0' : '0';
            var alphabet = '0123456789abcdef';
            var out = '';
            var b = BigInt(baseOut);
            while (n > 0n) {
                out = alphabet[Number(n % b)] + out;
                n = n / b;
            }
            return value < 0n ? '-' + out : out;
        }
        return { bin: write(2), oct: write(8), dec: write(10), hex: write(16) };
    }

    var DIFF_LINE_LIMIT = 2000;
    var DIFF_CONTEXT = 3;

    function escapeHtml(value) {
        return String(value == null ? '' : value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function normalizeDiffText(text) {
        return String(text == null ? '' : text).replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    }

    function linesOfDiff(text) {
        var normalized = normalizeDiffText(text);
        if (normalized.charAt(normalized.length - 1) === '\n') normalized = normalized.slice(0, -1);
        if (!normalized) return [];
        return normalized.split('\n');
    }

    function diffLineKey(line, options) {
        var key = String(line == null ? '' : line);
        if (options && options.ignoreWhitespace) key = key.replace(/\s+/g, ' ').trim();
        if (options && options.ignoreCase) key = key.toLowerCase();
        return key;
    }

    function numberedDiffLines(text, ignoreBlankLines) {
        var lines = linesOfDiff(text);
        var out = [];
        for (var i = 0; i < lines.length; i++) {
            if (ignoreBlankLines && !String(lines[i]).trim()) continue;
            out.push({ no: i + 1, text: lines[i] });
        }
        return out;
    }

    function diffLines(leftText, rightText, options) {
        var opts = options || {};
        var leftLines = linesOfDiff(leftText);
        var rightLines = linesOfDiff(rightText);
        if (leftLines.length > DIFF_LINE_LIMIT || rightLines.length > DIFF_LINE_LIMIT) throw fail('too-large');

        var left = numberedDiffLines(leftText, !!opts.ignoreBlankLines);
        var right = numberedDiffLines(rightText, !!opts.ignoreBlankLines);
        var leftKeys = left.map(function (line) { return diffLineKey(line.text, opts); });
        var rightKeys = right.map(function (line) { return diffLineKey(line.text, opts); });
        var n = left.length;
        var m = right.length;
        var lcs = new Array(n + 1);
        for (var i = 0; i <= n; i++) lcs[i] = new Uint16Array(m + 1);
        for (var row = n - 1; row >= 0; row--) {
            for (var col = m - 1; col >= 0; col--) {
                lcs[row][col] = leftKeys[row] === rightKeys[col]
                    ? lcs[row + 1][col + 1] + 1
                    : Math.max(lcs[row + 1][col], lcs[row][col + 1]);
            }
        }

        var rows = [];
        var added = 0;
        var removed = 0;
        var leftIndex = 0;
        var rightIndex = 0;
        while (leftIndex < n && rightIndex < m) {
            if (leftKeys[leftIndex] === rightKeys[rightIndex]) {
                rows.push({
                    type: 'same',
                    text: left[leftIndex].text,
                    leftText: left[leftIndex].text,
                    rightText: right[rightIndex].text,
                    leftNo: left[leftIndex].no,
                    rightNo: right[rightIndex].no
                });
                leftIndex++;
                rightIndex++;
            } else if (lcs[leftIndex + 1][rightIndex] >= lcs[leftIndex][rightIndex + 1]) {
                rows.push({
                    type: 'remove',
                    text: left[leftIndex].text,
                    leftText: left[leftIndex].text,
                    rightText: '',
                    leftNo: left[leftIndex].no,
                    rightNo: null
                });
                removed++;
                leftIndex++;
            } else {
                rows.push({
                    type: 'add',
                    text: right[rightIndex].text,
                    leftText: '',
                    rightText: right[rightIndex].text,
                    leftNo: null,
                    rightNo: right[rightIndex].no
                });
                added++;
                rightIndex++;
            }
        }
        while (leftIndex < n) {
            rows.push({
                type: 'remove',
                text: left[leftIndex].text,
                leftText: left[leftIndex].text,
                rightText: '',
                leftNo: left[leftIndex].no,
                rightNo: null
            });
            removed++;
            leftIndex++;
        }
        while (rightIndex < m) {
            rows.push({
                type: 'add',
                text: right[rightIndex].text,
                leftText: '',
                rightText: right[rightIndex].text,
                leftNo: null,
                rightNo: right[rightIndex].no
            });
            added++;
            rightIndex++;
        }
        return {
            rows: rows,
            added: added,
            removed: removed,
            leftCount: leftLines.length,
            rightCount: rightLines.length
        };
    }

    function tokenizeDiffLine(line) {
        var text = String(line == null ? '' : line);
        var tokens = text.match(/(\s+|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[A-Za-z0-9_.:-]+|[^A-Za-z0-9_\s]+)/g);
        return tokens || (text ? [text] : []);
    }

    function tokenKey(token, options) {
        return diffLineKey(token, options);
    }

    function lcsTable(left, right, equal) {
        var n = left.length;
        var m = right.length;
        var table = new Array(n + 1);
        for (var i = 0; i <= n; i++) table[i] = new Uint16Array(m + 1);
        for (var row = n - 1; row >= 0; row--) {
            for (var col = m - 1; col >= 0; col--) {
                table[row][col] = equal(left[row], right[col])
                    ? table[row + 1][col + 1] + 1
                    : Math.max(table[row + 1][col], table[row][col + 1]);
            }
        }
        return table;
    }

    function charDiffParts(leftText, rightText, options) {
        var left = String(leftText == null ? '' : leftText).split('');
        var right = String(rightText == null ? '' : rightText).split('');
        if (left.length > 240 || right.length > 240) {
            return {
                left: leftText ? [{ type: 'remove', text: leftText }] : [],
                right: rightText ? [{ type: 'add', text: rightText }] : []
            };
        }
        var table = lcsTable(left, right, function (a, b) {
            return tokenKey(a, options) === tokenKey(b, options);
        });
        var leftParts = [];
        var rightParts = [];
        var i = 0;
        var j = 0;
        function push(list, type, text) {
            if (!text) return;
            var last = list[list.length - 1];
            if (last && last.type === type) last.text += text;
            else list.push({ type: type, text: text });
        }
        while (i < left.length && j < right.length) {
            if (tokenKey(left[i], options) === tokenKey(right[j], options)) {
                push(leftParts, 'same', left[i]);
                push(rightParts, 'same', right[j]);
                i++;
                j++;
            } else if (table[i + 1][j] >= table[i][j + 1]) {
                push(leftParts, 'remove', left[i]);
                i++;
            } else {
                push(rightParts, 'add', right[j]);
                j++;
            }
        }
        while (i < left.length) push(leftParts, 'remove', left[i++]);
        while (j < right.length) push(rightParts, 'add', right[j++]);
        return { left: leftParts, right: rightParts };
    }

    function intraLineDiff(leftText, rightText, options) {
        var leftTokens = tokenizeDiffLine(leftText);
        var rightTokens = tokenizeDiffLine(rightText);
        var table = lcsTable(leftTokens, rightTokens, function (a, b) {
            return tokenKey(a, options) === tokenKey(b, options);
        });
        var leftParts = [];
        var rightParts = [];
        var i = 0;
        var j = 0;
        function push(list, type, text) {
            if (!text) return;
            var last = list[list.length - 1];
            if (last && last.type === type) last.text += text;
            else list.push({ type: type, text: text });
        }
        while (i < leftTokens.length && j < rightTokens.length) {
            if (tokenKey(leftTokens[i], options) === tokenKey(rightTokens[j], options)) {
                push(leftParts, 'same', leftTokens[i]);
                push(rightParts, 'same', rightTokens[j]);
                i++;
                j++;
            } else if (table[i + 1][j] >= table[i][j + 1]) {
                if (j < rightTokens.length && table[i + 1][j + 1] >= table[i + 1][j] && table[i + 1][j + 1] >= table[i][j + 1]) {
                    var leftToken = leftTokens[i];
                    var rightToken = rightTokens[j];
                    var shared = 0;
                    while (shared < leftToken.length && shared < rightToken.length && leftToken.charAt(shared) === rightToken.charAt(shared)) shared++;
                    var tail = 0;
                    while (
                        tail < leftToken.length - shared &&
                        tail < rightToken.length - shared &&
                        leftToken.charAt(leftToken.length - 1 - tail) === rightToken.charAt(rightToken.length - 1 - tail)
                    ) tail++;
                    if (shared + tail >= Math.min(leftToken.length, rightToken.length) * 0.4) {
                        var refined = charDiffParts(leftToken, rightToken, options);
                        refined.left.forEach(function (part) { push(leftParts, part.type, part.text); });
                        refined.right.forEach(function (part) { push(rightParts, part.type, part.text); });
                    } else {
                        push(leftParts, 'remove', leftToken);
                        push(rightParts, 'add', rightToken);
                    }
                    i++;
                    j++;
                } else {
                    push(leftParts, 'remove', leftTokens[i]);
                    i++;
                }
            } else {
                push(rightParts, 'add', rightTokens[j]);
                j++;
            }
        }
        while (i < leftTokens.length) {
            push(leftParts, 'remove', leftTokens[i]);
            i++;
        }
        while (j < rightTokens.length) {
            push(rightParts, 'add', rightTokens[j]);
            j++;
        }
        return { left: leftParts, right: rightParts };
    }

    function pairDiffRows(rows, options) {
        var list = Array.isArray(rows) ? rows : [];
        var paired = [];
        var index = 0;
        while (index < list.length) {
            var row = list[index];
            if (row.type === 'same') {
                paired.push({
                    type: 'same',
                    leftNo: row.leftNo,
                    rightNo: row.rightNo,
                    leftText: row.leftText != null ? row.leftText : row.text,
                    rightText: row.rightText != null ? row.rightText : row.text,
                    leftParts: null,
                    rightParts: null
                });
                index++;
                continue;
            }
            var removes = [];
            var adds = [];
            while (index < list.length && list[index].type === 'remove') {
                removes.push(list[index]);
                index++;
            }
            while (index < list.length && list[index].type === 'add') {
                adds.push(list[index]);
                index++;
            }
            var count = Math.max(removes.length, adds.length);
            for (var i = 0; i < count; i++) {
                var left = removes[i] || null;
                var right = adds[i] || null;
                var item = {
                    type: left && right ? 'change' : left ? 'remove' : 'add',
                    leftNo: left ? left.leftNo : null,
                    rightNo: right ? right.rightNo : null,
                    leftText: left ? left.text : '',
                    rightText: right ? right.text : '',
                    leftParts: null,
                    rightParts: null
                };
                if (left && right) {
                    var parts = intraLineDiff(item.leftText, item.rightText, options);
                    item.leftParts = parts.left;
                    item.rightParts = parts.right;
                }
                paired.push(item);
            }
        }
        return paired;
    }

    function collectDiffBlocks(rows) {
        var list = Array.isArray(rows) ? rows : [];
        var blocks = [];
        var start = -1;
        for (var i = 0; i < list.length; i++) {
            if (list[i].type !== 'same') {
                if (start < 0) start = i;
            } else if (start >= 0) {
                blocks.push({ start: start, end: i - 1, index: blocks.length });
                start = -1;
            }
        }
        if (start >= 0) blocks.push({ start: start, end: list.length - 1, index: blocks.length });
        return blocks;
    }

    function partsHtml(parts, fallback) {
        if (!parts || !parts.length) return escapeHtml(fallback === '' ? ' ' : fallback);
        return parts.map(function (part) {
            var text = part.text === '' ? ' ' : part.text;
            if (part.type === 'same') return escapeHtml(text);
            return '<span class="tk-diff-chunk is-' + part.type + '">' + escapeHtml(text) + '</span>';
        }).join('');
    }

    function hunkRange(start, count) {
        if (count === 1) return String(start);
        return start + ',' + count;
    }

    function formatUnifiedDiff(diff, options) {
        var result = diff && Array.isArray(diff.rows) ? diff : { rows: [], added: 0, removed: 0 };
        var oldName = (options && options.oldName) || 'original';
        var newName = (options && options.newName) || 'modified';
        var context = options && options.context != null ? options.context : DIFF_CONTEXT;
        if (result.added === 0 && result.removed === 0) return '';

        var rows = result.rows;
        var changed = [];
        for (var i = 0; i < rows.length; i++) {
            if (rows[i].type !== 'same') changed.push(i);
        }
        if (!changed.length) return '';

        var groups = [];
        var groupStart = Math.max(0, changed[0] - context);
        var groupEnd = Math.min(rows.length - 1, changed[0] + context);
        for (var c = 1; c < changed.length; c++) {
            var nextStart = Math.max(0, changed[c] - context);
            var nextEnd = Math.min(rows.length - 1, changed[c] + context);
            if (nextStart <= groupEnd + 1) {
                groupEnd = nextEnd;
            } else {
                groups.push([groupStart, groupEnd]);
                groupStart = nextStart;
                groupEnd = nextEnd;
            }
        }
        groups.push([groupStart, groupEnd]);

        var lines = ['--- ' + oldName, '+++ ' + newName];
        groups.forEach(function (group) {
            var slice = rows.slice(group[0], group[1] + 1);
            var oldStart = 0;
            var newStart = 0;
            var oldCount = 0;
            var newCount = 0;
            slice.forEach(function (row) {
                if (row.type !== 'add') {
                    if (!oldStart) oldStart = row.leftNo || 0;
                    oldCount++;
                }
                if (row.type !== 'remove') {
                    if (!newStart) newStart = row.rightNo || 0;
                    newCount++;
                }
            });
            if (!oldCount) oldStart = slice[0] && slice[0].leftNo ? slice[0].leftNo : (slice[0] && slice[0].rightNo ? Math.max(0, slice[0].rightNo - 1) : 0);
            if (!newCount) newStart = slice[0] && slice[0].rightNo ? slice[0].rightNo : (slice[0] && slice[0].leftNo ? Math.max(0, slice[0].leftNo - 1) : 0);
            if (!oldStart && oldCount) oldStart = 1;
            if (!newStart && newCount) newStart = 1;
            lines.push('@@ -' + hunkRange(oldStart, oldCount) + ' +' + hunkRange(newStart, newCount) + ' @@');
            slice.forEach(function (row) {
                var mark = row.type === 'add' ? '+' : row.type === 'remove' ? '-' : ' ';
                var text = row.type === 'add' ? (row.rightText != null ? row.rightText : row.text) : (row.leftText != null ? row.leftText : row.text);
                lines.push(mark + text);
            });
        });
        return lines.join('\n') + '\n';
    }

    function unifiedViewRows(diff) {
        var rows = diff && Array.isArray(diff.rows) ? diff.rows : [];
        return rows.map(function (row) {
            return {
                type: row.type,
                mark: row.type === 'add' ? '+' : row.type === 'remove' ? '-' : ' ',
                leftNo: row.leftNo,
                rightNo: row.rightNo,
                text: row.type === 'add' ? (row.rightText != null ? row.rightText : row.text) : (row.leftText != null ? row.leftText : row.text)
            };
        });
    }

    function renderUnifiedHtml(diff) {
        return unifiedViewRows(diff).map(function (row) {
            var leftNo = row.leftNo == null ? '' : String(row.leftNo);
            var rightNo = row.rightNo == null ? '' : String(row.rightNo);
            var text = row.text === '' ? ' ' : row.text;
            return '<div class="tk-diff-line is-' + row.type + '">' +
                '<span class="tk-diff-no">' + escapeHtml(leftNo) + '</span>' +
                '<span class="tk-diff-no">' + escapeHtml(rightNo) + '</span>' +
                '<span class="tk-diff-mark">' + escapeHtml(row.mark) + '</span>' +
                '<code>' + escapeHtml(text) + '</code>' +
                '</div>';
        }).join('');
    }

    function renderSideBySideHtml(diff, options) {
        return pairDiffRows(diff && diff.rows, options).map(function (row) {
            var leftClass = row.type === 'same' ? 'is-same' : row.leftNo == null ? 'is-empty' : 'is-remove';
            var rightClass = row.type === 'same' ? 'is-same' : row.rightNo == null ? 'is-empty' : 'is-add';
            var leftText = row.leftText === '' && row.leftNo == null ? '' : (row.leftText === '' ? ' ' : row.leftText);
            var rightText = row.rightText === '' && row.rightNo == null ? '' : (row.rightText === '' ? ' ' : row.rightText);
            return '<div class="tk-diff-split-row">' +
                '<div class="tk-diff-pane ' + leftClass + '">' +
                '<span class="tk-diff-no">' + escapeHtml(row.leftNo == null ? '' : String(row.leftNo)) + '</span>' +
                '<code>' + partsHtml(row.leftParts, leftText) + '</code>' +
                '</div>' +
                '<div class="tk-diff-pane ' + rightClass + '">' +
                '<span class="tk-diff-no">' + escapeHtml(row.rightNo == null ? '' : String(row.rightNo)) + '</span>' +
                '<code>' + partsHtml(row.rightParts, rightText) + '</code>' +
                '</div>' +
                '</div>';
        }).join('');
    }

    function toolMatchesQuery(label, hint, query) {
        var needle = String(query == null ? '' : query).trim().toLowerCase();
        if (!needle) return true;
        var hay = (String(label == null ? '' : label) + ' ' + String(hint == null ? '' : hint)).toLowerCase();
        return hay.indexOf(needle) !== -1;
    }

    function clampDiffZoom(value) {
        var zoom = Number(value);
        if (!isFinite(zoom)) return 100;
        zoom = Math.round(zoom);
        if (zoom < 70) return 70;
        if (zoom > 200) return 200;
        return zoom;
    }

    function stepDiffZoom(current, direction) {
        var zoom = clampDiffZoom(current);
        var step = direction < 0 ? -10 : 10;
        return clampDiffZoom(zoom + step);
    }

    function readStoredDiffZoom(raw) {
        if (raw == null || raw === '') return 100;
        return clampDiffZoom(raw);
    }

    function readStoredNavCollapsed(raw) {
        return raw === '1' || raw === 'true';
    }

    function nextNavCollapsed(collapsed) {
        return !collapsed;
    }

    function convertCase(text) {
        var raw = String(text == null ? '' : text).trim();
        if (!raw) throw fail('empty');
        var split = raw
            .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
            .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2');
        var words = split.split(/[^A-Za-z0-9]+/).filter(function (part) {
            return part.length > 0;
        }).map(function (part) {
            return part.toLowerCase();
        });
        if (!words.length) throw fail('empty');
        function cap(word) {
            return word.charAt(0).toUpperCase() + word.slice(1);
        }
        return {
            camel: words[0] + words.slice(1).map(cap).join(''),
            pascal: words.map(cap).join(''),
            snake: words.join('_'),
            kebab: words.join('-'),
            constant: words.join('_').toUpperCase()
        };
    }

    function convertLetterCase(text) {
        const raw = String(text == null ? '' : text);
        if (!raw.trim()) throw fail('empty');
        const lower = raw.toLowerCase();
        const title = lower.replace(/(^|[\s\-/])([a-z])/g, function (_, sep, ch) {
            return sep + ch.toUpperCase();
        });
        const sentence = lower.replace(/(^|[.!?]+[ \t]*|\n+)([a-z])/g, function (_, sep, ch) {
            return sep + ch.toUpperCase();
        });
        return {
            upper: raw.toUpperCase(),
            lower: lower,
            title: title,
            sentence: sentence
        };
    }

    async function verifyJwtHmac(decoded, secret) {
        const alg = decoded && decoded.header ? decoded.header.alg : '';
        const hashes = { HS256: 'SHA-256', HS384: 'SHA-384', HS512: 'SHA-512' };
        const hash = hashes[alg];
        if (!hash) throw fail('unsupported-alg', alg || '');
        if (!decoded.signature) throw fail('no-signature');
        if (!secret) throw fail('empty-secret');
        const subtle = (typeof crypto !== 'undefined' && crypto.subtle) ? crypto.subtle : null;
        if (!subtle) throw fail('no-webcrypto');
        const key = await subtle.importKey(
            'raw',
            new TextEncoder().encode(secret),
            { name: 'HMAC', hash: hash },
            false,
            ['verify']
        );
        const signature = base64ToBytes(decoded.signature, { url: true });
        return subtle.verify('HMAC', key, signature, new TextEncoder().encode(decoded.signingInput));
    }

    return {
        md5: md5,
        bytesToHex: bytesToHex,
        hexToBytes: hexToBytes,
        bytesToBase64: bytesToBase64,
        base64ToBytes: base64ToBytes,
        transcode: transcode,
        decodeJwt: decodeJwt,
        verifyJwtHmac: verifyJwtHmac,
        parseTimestamp: parseTimestamp,
        parseDateInput: parseDateInput,
        relativeParts: relativeParts,
        shiftRelative: shiftRelative,
        weekOf: weekOf,
        formatJson: formatJson,
        sortJson: sortJson,
        transformUrl: transformUrl,
        parseUrlInfo: parseUrlInfo,
        testRegex: testRegex,
        convertRadix: convertRadix,
        diffLines: diffLines,
        pairDiffRows: pairDiffRows,
        intraLineDiff: intraLineDiff,
        collectDiffBlocks: collectDiffBlocks,
        formatUnifiedDiff: formatUnifiedDiff,
        unifiedViewRows: unifiedViewRows,
        renderUnifiedHtml: renderUnifiedHtml,
        renderSideBySideHtml: renderSideBySideHtml,
        toolMatchesQuery: toolMatchesQuery,
        clampDiffZoom: clampDiffZoom,
        stepDiffZoom: stepDiffZoom,
        readStoredDiffZoom: readStoredDiffZoom,
        readStoredNavCollapsed: readStoredNavCollapsed,
        nextNavCollapsed: nextNavCollapsed,
        escapeHtml: escapeHtml,
        convertCase: convertCase,
        convertLetterCase: convertLetterCase
    };
});
