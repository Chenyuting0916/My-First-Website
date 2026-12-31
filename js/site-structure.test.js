const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const personalPages = ['index.html', 'about.html', 'Portfolio.html', 'works.html'];

function read(name) {
    return fs.readFileSync(path.join(root, name), 'utf8');
}

function navSignature(html) {
    const nav = html.match(/<nav class="navbar[\s\S]*?<\/nav>/);
    assert.ok(nav, 'page is missing the top navigation');
    return nav[0]
        .replace(/\saria-current="page"/g, '')
        .replace(/ class="nav-item active"/g, ' class="nav-item"')
        .replace(/\s+/g, ' ');
}

function footerHrefs(html) {
    const footer = html.match(/<footer id="footer"[\s\S]*?<\/footer>/);
    assert.ok(footer, 'page is missing the footer');
    return [...footer[0].matchAll(/href="([^"]+)"/g)].map((match) => match[1]);
}

function flatten(value, prefix, out) {
    if (value && typeof value === 'object' && !Array.isArray(value)) {
        for (const key of Object.keys(value)) {
            flatten(value[key], prefix ? prefix + '.' + key : key, out);
        }
        return;
    }
    out.push(prefix);
}

test('the personal pages share one navigation and one footer', () => {
    const html = personalPages.map(read);
    const navs = html.map(navSignature);
    for (const nav of navs) {
        assert.equal(nav, navs[0]);
    }
    const footers = html.map(footerHrefs);
    for (const footer of footers) {
        assert.deepEqual(footer, footers[0]);
    }
    assert.deepEqual(footers[0], [
        'https://github.com/Chenyuting0916',
        'https://www.linkedin.com/in/yuting-chen-63738b135/',
        'mailto:tim376755000@gmail.com'
    ]);
    for (const name of personalPages) {
        assert.match(read(name), /href="tools\.html"/);
    }
});

test('personal pages stay free of resume internals and private contact details', () => {
    const blocked = [
        '75,000',
        '75000',
        '966-440-210',
        '+886',
        'incident',
        'RCE',
        '4,900',
        '209k',
        'TOEIC',
        'Taipei, Taiwan'
    ];
    for (const name of personalPages.concat(['js/translations/zh.json', 'js/translations/en.json', 'js/translations/ja.json'])) {
        const text = read(name);
        for (const snippet of blocked) {
            assert.equal(text.includes(snippet), false, name + ' still contains ' + snippet);
        }
    }
    assert.match(read('index.html'), /https:\/\/tw-value-invest\.vercel\.app/);
    assert.match(read('Portfolio.html'), /https:\/\/tw-value-invest\.vercel\.app/);
});

test('the works tree lists the public projects and opens the tools', () => {
    const html = read('works.html');
    assert.match(html, /href="tools\.html"/);
    assert.match(html, /href="https:\/\/tw-value-invest\.vercel\.app"/);
    assert.match(html, /href="https:\/\/disciplineapp\.azurewebsites\.net\/"/);
    assert.match(html, /href="https:\/\/github\.com\/Chenyuting0916\/DisciplineApp"/);
    assert.match(html, /href="https:\/\/github\.com\/Chenyuting0916\/TwStock"/);
    assert.match(html, /href="https:\/\/timeminer\.azurewebsites\.net\/"/);
    assert.match(html, /href="https:\/\/github\.com\/Chenyuting0916\/MinerMVC"/);
    assert.match(html, /href="https:\/\/github\.com\/Chenyuting0916\/Level"/);
    assert.match(html, /href="https:\/\/github\.com\/Chenyuting0916\/LearnFlask"/);
    assert.match(read('Portfolio.html'), /img\/work\/learnflask\.png/);
    assert.match(read('Portfolio.html'), /img\/work\/level\.jpg/);
    assert.equal(fs.existsSync(path.join(root, 'img/work/learnflask.png')), true);
    assert.equal(fs.existsSync(path.join(root, 'img/work/level.jpg')), true);
    const toolLink = html.match(/<a[^>]*href="tools\.html"[^>]*>/);
    assert.ok(toolLink);
    assert.equal(/target=/.test(toolLink[0]), false);
});

test('the tools page does not link back to the personal site', () => {
    const html = read('tools.html');
    assert.equal(html.includes('index.html'), false);
    assert.equal(html.includes('about.html'), false);
    assert.equal(html.includes('Portfolio.html'), false);
    assert.equal(html.includes('works.html'), false);
    assert.equal(html.includes('Tim Chen'), false);
    assert.equal(html.includes('github.com/Chenyuting0916'), false);
    assert.equal(html.includes('linkedin.com'), false);
    assert.equal(html.includes('tim376755000'), false);
    assert.equal(html.includes('id="footer"'), false);
    assert.match(html, /class="tk-appbar"/);
    assert.match(html, /id="relAmount"/);
});

test('pages pin jQuery 3.7.1 and a script policy that blocks inline handlers', () => {
    const pages = ['index.html', 'about.html', 'Portfolio.html', 'works.html', 'tools.html'];
    const jquery = read('js/jquery-3.7.1.min.js');
    assert.match(jquery, /jQuery v3\.7\.1/);
    assert.equal(fs.existsSync(path.join(root, 'js/jquery-3.4.1.min.js')), false);
    for (const name of pages) {
        const html = read(name);
        assert.equal(html.includes('jquery-3.4.1'), false, name);
        assert.match(html, /src="js\/jquery-3\.7\.1\.min\.js"/);
        assert.equal(/onchange\s*=/.test(html), false, name);
        const csp = html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/);
        assert.ok(csp, name);
        assert.match(csp[1], /(?:^|; )script-src 'self'(?:;|$)/);
        assert.equal(/script-src[^;]*unsafe-inline/.test(csp[1]), false, name);
        assert.match(csp[1], /style-src 'self' 'unsafe-inline'/);
        assert.match(csp[1], /connect-src 'self'/);
    }
});

test('external links that open a new tab keep noopener and noreferrer', () => {
    const pages = personalPages.concat(['tools.html']);
    for (const name of pages) {
        const html = read(name);
        const links = [...html.matchAll(/<a\b[^>]*target="_blank"[^>]*>/g)];
        for (const match of links) {
            assert.match(match[0], /rel="noopener noreferrer"/, name + ' is missing noreferrer: ' + match[0]);
        }
    }
});

test('zh, en, and ja use the same translation keys', () => {
    const langs = ['zh', 'en', 'ja'].map((lang) => {
        const keys = [];
        flatten(JSON.parse(read('js/translations/' + lang + '.json')), '', keys);
        return keys.sort();
    });
    assert.deepEqual(langs[1], langs[0]);
    assert.deepEqual(langs[2], langs[0]);
});

test('inner pages publish open graph and canonical urls', () => {
    const pages = {
        'about.html': 'https://chenyuting0916.github.io/My-First-Website/about.html',
        'Portfolio.html': 'https://chenyuting0916.github.io/My-First-Website/Portfolio.html',
        'works.html': 'https://chenyuting0916.github.io/My-First-Website/works.html'
    };
    for (const [name, url] of Object.entries(pages)) {
        const html = read(name);
        assert.match(html, new RegExp('property="og:url" content="' + url + '"'));
        assert.match(html, new RegExp('rel="canonical" href="' + url + '"'));
        assert.match(html, /property="og:title"/);
        assert.match(html, /property="og:description"/);
    }
    const tools = read('tools.html');
    assert.equal(tools.includes('og:'), false);
    assert.equal(tools.includes('rel="canonical"'), false);
});

test('lowercase portfolio url redirects to Portfolio.html', () => {
    const html = read('portfolio.html');
    assert.match(html, /url=Portfolio\.html/);
    assert.match(html, /src="js\/portfolio-redirect\.js"/);
    assert.match(read('js/portfolio-redirect.js'), /Portfolio\.html/);
    assert.equal(html.includes('id="footer"'), false);
    assert.equal(html.includes('checksum'), false);
});

test('tools page has a main heading and names the unlabeled controls', () => {
    const html = read('tools.html');
    assert.match(html, /id="toolNavToggle"/);
    assert.match(html, /aria-controls="toolSidebar"/);
    assert.match(html, /aria-expanded="true"/);
    assert.match(html, /class="tk-nav-toggle-bars"/);
    assert.match(html, /id="toolSidebar"/);
    assert.match(html, /id="toolSearch"/);
    assert.match(html, /data-i18n-placeholder="tools.searchPlaceholder"/);
    assert.match(html, /data-i18n="tools.groups.time"/);
    assert.match(html, /data-i18n="tools.groups.data"/);
    assert.match(html, /data-i18n="tools.groups.secure"/);
    assert.match(html, /data-i18n="tools.groups.inspect"/);
    assert.match(html, /data-i18n="tools.groups.text"/);
    assert.match(html, /id="diffZoomOut"/);
    assert.match(html, /id="diffZoomIn"/);
    assert.match(html, /id="diffZoomReset"/);
    assert.match(html, /id="diffWrap"/);
    assert.match(html, /id="diffHeads"/);
    assert.match(html, /id="diffPaneLeftHead"/);
    assert.match(html, /id="diffPaneRightHead"/);
    assert.match(html, /class="tk-seg tk-seg-switch"/);
    assert.match(html, /<main\b[^>]*\bid="content"/);
    assert.match(html, /<h1\b[\s\S]*?<\/h1>/);
    const controls = {
        datePicker: 'dateToUnixTitle',
        weekDate: 'weekPickTitle',
        jsonInput: 'jsonInputLabel',
        jsonOutput: 'jsonOutputLabel',
        yamlInput: 'yamlInputLabel',
        yamlOutput: 'yamlOutputLabel',
        codecIn: 'codecInLabel',
        codecOut: 'codecOutLabel',
        urlIn: 'urlInLabel',
        urlOut: 'urlOutLabel',
        md5Text: 'md5TextLabel',
        jwtInput: 'jwtTitle',
        radixIn: 'radixTitle'
    };
    for (const [id, labelId] of Object.entries(controls)) {
        const tag = html.match(new RegExp('<(?:input|textarea)\\b[^>]*\\bid="' + id + '"[^>]*>'));
        assert.ok(tag, id);
        assert.match(tag[0], new RegExp('aria-labelledby="' + labelId + '"'));
        assert.match(html, new RegExp('\\bid="' + labelId + '"'));
    }
});

test('style.css does not remove the keyboard focus outline', () => {
    const css = read('css/style.css');
    assert.match(css, /a:focus:not\(:focus-visible\)/);
    assert.match(css, /\.navbar-custom \.nav li a:focus:not\(:focus-visible\)\s*\{[^}]*outline:\s*0/);
    assert.equal(/a:focus\s*\{[^}]*outline:\s*none/.test(css), false);
    assert.equal(/\.navbar-custom \.nav li a:focus\s*,\s*\.navbar-custom \.nav li a:active\s*\{[^}]*outline/.test(css), false);
});
