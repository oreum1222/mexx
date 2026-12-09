# 윈터 네이비 색 파일 만들기.
# 각 페이지의 <style> 안 색 선언만 뽑아 윈터 네이비 색으로 바꾸고, 선택자 앞에
# html[data-theme="winter-navy"]를 붙여 theme/winter-navy/<페이지>.css 로 저장한다.
# 페이지 디자인(미드나잇)을 고친 뒤에는 저장소 폴더에서 `python tools/build_theme.py` 를 다시 실행한다.
# 글꼴, 크기, 배치는 건드리지 않고 색만 바꾼다.
import re, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGES = ['index', '404', 'benefits', 'finder', 'course', 'courses', 'students', 'teacher',
         'library', 'library-post', 'makeup']
P = 'html[data-theme="winter-navy"]'
NAVY = (24, 38, 61); LIGHT = (255, 255, 255)
def lum(c): return (0.2126*c[0] + 0.7152*c[1] + 0.0722*c[2]) / 255
def sat(c): return (max(c) - min(c)) / 255
def mix(a, b, t): return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))
def conv(c): return c if sat(c) > 0.35 else mix(NAVY, LIGHT, 1 - lum(c))
def hx(c): return '#%02x%02x%02x' % c
def conv_value(prop, v):
    def rh(m):
        h = m.group(1); h = ''.join(ch*2 for ch in h) if len(h) == 3 else h
        return hx(conv(tuple(int(h[i:i+2], 16) for i in (0, 2, 4))))
    def rr(m):
        c = tuple(int(m.group(i)) for i in (1, 2, 3)); a = float(m.group(4))
        if lum(c) > 0.6: return 'rgba(24,38,61,%s)' % round(min(a * 1.1, 1), 3)
        if lum(c) < 0.06:
            if 'shadow' in prop or prop == 'filter': return 'rgba(24,38,61,%s)' % round(a * 0.3, 3)
            return 'rgba(233,238,245,%s)' % a
        return 'rgba(%d,%d,%d,%s)' % (*conv(c), a)
    v2 = re.sub(r'rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)', rr, v)
    v2 = re.sub(r'#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b', rh, v2)
    return v2
def prefix(sel):
    out = []
    for x in sel.split(','):
        x = x.strip()
        if not x: continue
        if x in (':root', 'html', 'html.dark', ':root, html.dark'): out.append(P)
        elif x.startswith('html.light'): continue
        elif x.startswith('html'): out.append(P + x[4:])
        else: out.append(P + ' ' + x)
    return ','.join(out)
def rules(css):
    out = []; i = 0; n = len(css)
    while i < n:
        j = css.find('{', i)
        if j < 0: break
        head = css[i:j].strip(); depth = 1; k = j + 1
        while depth and k < n:
            depth += {'{': 1, '}': -1}.get(css[k], 0); k += 1
        body = css[j+1:k-1]
        if head.startswith('@media'):
            inner = rules(body)
            if inner: out.append(head + '{\n' + inner + '\n}')
        elif not head.startswith('@'):
            decls = []
            for d in body.split(';'):
                if ':' not in d: continue
                p, v = d.split(':', 1); p = p.strip()
                if p.startswith('--c-'): continue          # 테일윈드 색 변수는 아래 TW에서 직접 정함
                v2 = conv_value(p, v)
                if v2 != v: decls.append('%s:%s' % (p, v2.strip()))
            sel = prefix(head)
            if decls and sel: out.append('%s{%s}' % (sel, ';'.join(decls)))
        i = k
    return '\n'.join(out)

COMMON = '''
/* ---- 공통 손질 ---- */
%(P)s{--bg:#e9eef5;--ink:#18263d;--muted:#58606c;--accent:#18263d;--line:rgba(24,38,61,.13);--card:#ffffff;--card2:#f4f7fb;}
%(P)s body{background:linear-gradient(180deg,#eef2f8 0%%,#e9eef5 40%%,#e3eaf3 100%%);}
%(P)s [style*="rgba(237,237,234,.1),transparent"]{background:radial-gradient(circle,rgba(58,104,156,.12),transparent 70%%)!important;}
%(P)s [style*="color:#ededea"]{color:#18263d!important;}
%(P)s [style*="color:#cfcfcb"]{color:#3a4659!important;}
%(P)s [style*="linear-gradient(90deg,#ededea"]{background:#18263d!important;}
%(P)s [style*="linear-gradient(135deg,#ededea"]{background:#18263d!important;color:#fff!important;}
%(P)s [style*="background:rgba(237,237,234,.10)"]{background:rgba(24,38,61,.06)!important;border-color:rgba(24,38,61,.2)!important;}
%(P)s [style*="#17181d"],%(P)s [style*="#1a1b20"]{background:linear-gradient(135deg,#dfe7f1,#eef2f8)!important;}
'''
TW = '''
/* ---- 테일윈드 페이지 색 변수 ---- */
%(P)s{--c-background:233 238 245;--c-surface-bright:238 242 248;--c-surface:233 238 245;
  --c-surface-container-lowest:255 255 255;--c-surface-container-low:247 249 252;--c-surface-container:241 244 249;
  --c-surface-container-high:230 235 242;--c-surface-container-highest:214 222 234;
  --c-outline-variant:214 222 234;--c-outline:138 148 166;--c-on-surface:24 38 61;--c-on-surface-variant:88 96 108;
  --c-secondary:24 38 61;--c-on-secondary:255 255 255;--c-on-primary:255 255 255;--c-secondary-fixed:221 230 241;
  --c-on-tertiary-container:24 38 61;--c-tertiary-fixed:24 38 61;--c-tertiary-container:233 238 245;
  --c-primary:24 38 61;--c-primary-container:227 234 243;--c-on-primary-container:88 96 108;}
%(P)s body{background:rgb(233 238 245);}
'''
INDEX = '''
/* ---- 첫 페이지 손질 ---- */
%(P)s h1 .soft{color:#3a689c;}
%(P)s .hscrim{background:linear-gradient(90deg,rgba(238,242,248,.98) 0%%,rgba(238,242,248,.94) 36%%,rgba(238,242,248,.6) 56%%,rgba(238,242,248,.1) 80%%,transparent 100%%),linear-gradient(0deg,rgba(233,238,245,.9) 0%%,transparent 30%%),linear-gradient(180deg,rgba(238,242,248,.9) 0%%,transparent 22%%);}
%(P)s .course,%(P)s .scard,%(P)s .vid,%(P)s .qcard,%(P)s .ytcard,%(P)s .clockwrap,%(P)s .ytstats>div{background:#fff;}
%(P)s .courses.ruled .course{background:none;}
%(P)s .top nav a.apply,%(P)s .btn,%(P)s .smpop-cta .p,%(P)s .ask .send,%(P)s .course:hover .go{background:#18263d;color:#fff;}
%(P)s .winter{background:linear-gradient(180deg,#dfe7f1 0%%,#e9eef5 100%%);}
%(P)s .ttt{background:#fff;border:1px solid #d6deea;box-shadow:0 24px 50px -30px rgba(24,38,61,.35);}
%(P)s .ttt-block.gm{background:#3a689c;border:0;}
%(P)s .ttt-block.su{background:#18263d;border:0;}
%(P)s .ttt-block,%(P)s .ttt-block h4{color:#fff;}
%(P)s .ttt-block .tag{color:rgba(255,255,255,.72);} %(P)s .ttt-block .tm{color:#e6edf6;} %(P)s .ttt-block .mt{color:#cfdceb;}
%(P)s .gbar.to{background:linear-gradient(180deg,#18263d,#3a689c);box-shadow:none;}
%(P)s .wcta .wapply{background:#18263d;color:#fff;border-color:#18263d;}
%(P)s .herologo{filter:brightness(0) opacity(.82);}
%(P)s .clocksvg{filter:invert(1) hue-rotate(180deg) brightness(.92) drop-shadow(0 14px 30px rgba(24,38,61,.18));}
%(P)s .bigclock .clocksvg{filter:invert(1) hue-rotate(180deg) brightness(.92) drop-shadow(0 20px 40px rgba(24,38,61,.2));}
'''
os.makedirs(os.path.join(ROOT, 'theme', 'winter-navy'), exist_ok=True)
for name in PAGES:
    s = open(os.path.join(ROOT, name + '.html'), encoding='utf-8').read()
    blocks = re.findall(r'<style[^>]*>(.*?)</style>', s, flags=re.S)
    css = '/* 윈터 네이비: %s.html 의 색만 바꾼다. tools/build_theme.py 가 만든 파일이므로 직접 고치지 말 것. */\n' % name
    css += '\n'.join(rules(re.sub(r'/\*.*?\*/', '', b, flags=re.S)) for b in blocks)
    css += COMMON % {'P': P}
    if 'tailwindcss' in s: css += TW % {'P': P}
    if name == 'index': css += INDEX % {'P': P}
    open(os.path.join(ROOT, 'theme', 'winter-navy', name + '.css'), 'w', encoding='utf-8').write(css)
    print(name, len(css))
