#!/usr/bin/env python3
"""Ежедневный ролик для бизнеса (стиль Куба). Голос по желанию: в story.json "voice":{"file":"voice.mp3","parts":[[начало,конец] на каждую сцену]}.  python3 make.py story.json OUT.mp4 REPO
Из story.json собирает сцены, звук и рендерит HyperFrames. Рядом с OUT кладёт check.jpg."""
import sys,json,random,subprocess,os,shutil,html as H,re
import numpy as np,soundfile as sf
os.makedirs(os.path.dirname(os.path.abspath(sys.argv[2])),exist_ok=True)
story=json.load(open(sys.argv[1]));OUT=os.path.abspath(sys.argv[2]);REPO=os.path.abspath(sys.argv[3])
SK=REPO+'/.claude/skills/';W=os.path.abspath('build');os.makedirs(W+'/assets/fonts',exist_ok=True)
TYPES='cut subs audio chat compare list clock number zoom light cta'.split()
THEMES={'night':('#1a2452','#0a0e24','#3d63ff'),'violet':('#3a1d5c','#150a28','#9a5cff'),'teal':('#0f4a4d','#06191f','#14b8a6'),'wine':('#55203a','#1c0913','#e0559a')}
MUSIC={'cyberpunk':140,'lofi':764,'clouds':175,'infinity':440,'brainiac':167,'percussion':527}
sc=story['scenes'];err=[]
if not 5<=len(sc)<=7: err.append('сцен должно быть 5-7')
if sc[-1]['type']!='cta': err.append('последняя сцена должна быть cta')
if story['theme'] not in THEMES: err.append('theme: '+', '.join(THEMES))
if story['music'] not in MUSIC: err.append('music: '+', '.join(MUSIC))
for i,s in enumerate(sc):
    if s['type'] not in TYPES: err.append(f'сцена {i+1}: type из {TYPES}')
    if i and s['type']==sc[i-1]['type']: err.append(f'сцена {i+1}: тип повторяется подряд')
    if not 1<=len(s['lines'])<=3: err.append(f'сцена {i+1}: 1-3 строки')
    for l in s['lines']:
        if len(l.replace('*',''))>16: err.append(f'сцена {i+1}: строка длиннее 16 знаков: {l}')
        if l.count('*') not in(0,2): err.append(f'сцена {i+1}: звёздочки парой: {l}')
    def lim(k,n,m):
        v=s.get(k)
        if not isinstance(v,list) or not n[0]<=len(v)<=n[1] or any(len(x)>m for x in v): err.append(f'сцена {i+1}: {k} - список {n[0]}-{n[1]} строк до {m} знаков')
    t=s['type']
    if t=='subs': lim('words',(2,4),9)
    if t=='chat': lim('messages',(1,2),22)
    if t=='list': lim('items',(2,3),20)
    if t=='compare': lim('pair',(2,2),22)
    if t in('number','clock') and not 1<=len(s.get('mark',''))<=4: err.append(f'сцена {i+1}: mark 1-4 знака')
    if t=='cta' and not 1<=len(s.get('comment',''))<=20: err.append(f'сцена {i+1}: comment до 20 знаков')
VO=story.get('voice')
if VO and (not os.path.exists(VO.get('file','')) or len(VO.get('parts',[]))!=len(sc) or any(b<=a for a,b in VO['parts'])): err.append('voice: нужен файл и parts [начало,конец] на каждую сцену')
if err: sys.exit('ОШИБКИ В story.json:\n'+'\n'.join(err))
R=random.Random(story['title']);B1,B2,AC=THEMES[story['theme']];RED='#ff3b2f'
js=[];cue=[];J=js.append;esc=H.escape
def C(k,t,db,peak=0): cue.append((k,t,db,peak))
def ft(e,a,b,d,ease,t): J(f"tl.fromTo('{e}',{a},{{...{b},duration:{d},ease:'{ease}'}},{t:.3f});")
def drop(e,t):
    ft(e,'{opacity:0,scale:2.5,rotation:-14}','{opacity:1,scale:1,rotation:-3}',.2,'power4.in',t-.2)
    J(f"tl.fromTo('.cam',{{y:16}},{{y:0,duration:.35,ease:'elastic.out(1,.35)',immediateRender:false}},{t:.3f});");C('thud',t,-13)
def person(extra=''): return f'<div class="fr">{extra}<div class="bd"></div><div class="hd"></div></div>'
def blk(p,spec):
    x=cx=0;o='';out=[]
    for i,(k,w) in enumerate(spec):
        bars=''.join(f'<i style="height:{R.randint(22,92)}%"></i>' for _ in range(max(3,w//13))) if k=='s' else ''
        o+=f'<div class="b {k}" id="{p}{i}" style="width:{w}px;left:{x}px">{bars}</div>';out.append((f'#{p}{i}',k,x,cx));x+=w
        if k=='s': cx+=w+4
    return o,out,(x-cx)/2
def obj(n,s,t):
    """html сцены n; t - момент посадки камеры"""
    k=s['type'];p=f'o{n}'
    if k=='cut':
        o,bl,off=blk(p,[('s',140),('x',90),('s',110),('x',110),('s',150),('x',80),('s',110)]);f=0
        for e,kk,x,cx in bl:
            if kk=='x':
                q=t+1+f*.15;d=70 if f%2 else -70;J(f"tl.to('{e}',{{y:-50,duration:.1}},{q:.3f}).to('{e}',{{y:420,rotation:{d},duration:.5,ease:'power2.in'}},{q+.1:.3f}).to('{e}',{{opacity:0,duration:.15}},{q+.42:.3f});");C('flip',q,-20);f+=1
        for e,kk,x,cx in bl:
            if kk=='s': J(f"tl.to('{e}',{{x:{cx+off-x:.1f},duration:.34,ease:'back.out(1.5)'}},{t+1.5:.3f});")
        C('pop',t+1.56,-17);return f'<div class="strip">{o}</div>'
    if k in('subs','zoom','light'):
        ft(f'#{p}','{y:160,rotationX:-24}','{y:0,rotationX:4}',.7,'power3.out',t-.25);inner=''
        if k=='subs':
            m=len(s['words']);st=.42
            for i,w in enumerate(s['words']):
                q=t+.7+i*st;ft(f'#{p}w{i}','{opacity:0,scale:.4}','{opacity:1,scale:1}',.14,'back.out(2)',q);C('pop',q,-19)
                if i<m-1: J(f"tl.set('#{p}w{i}',{{opacity:0}},{q+st:.3f});")
                inner+=f'<span class="cap" id="{p}w{i}"><u>{esc(w)}</u></span>'
            return f'<div class="panel vid2" id="{p}">{person()}{inner}</div>'
        if k=='zoom':
            for i,z in enumerate((1.28,1,1.5)):
                q=t+.7+i*.5;J(f"tl.to('#{p} .fr',{{scale:{z},duration:.07,ease:'power3.out'}},{q:.3f});");C('whoosh',q,-21,1)
            return f'<div class="panel vid2" id="{p}">{person()}<div class="rec">REC</div></div>'
        ft(f'#{p} .dk','{opacity:.86}','{opacity:0}',.12,'power2.out',t+1);C('click',t+1,-13);C('pop',t+1.02,-17)
        return f'<div class="panel vid2" id="{p}">{person("<div class=lamp></div>")}<div class="dk"></div></div>'
    if k=='audio':
        bars=''
        for i in range(30):
            h=R.choice([.25,.5,.8,1.4,2.6,3.2,.35,2]);bars+=f'<i id="{p}b{i}"></i>'
            ft(f'#{p}b{i}',f"{{scaleY:{h},backgroundColor:'{RED if h>1.9 else '#9db2ff'}'}}",f"{{scaleY:{1.3+.5*np.sin(i*1.1):.2f},backgroundColor:'#3ecf6a'}}",.3,'back.out(1.6)',t+1+i*.018)
        C('ding',t+1.5,-22);ft(f'#{p}','{y:160,rotationX:-24}','{y:0,rotationX:4}',.7,'power3.out',t-.25)
        return f'<div class="panel eqp" id="{p}">{bars}</div>'
    if k=='chat':
        ft(f'#{p}','{y:160,rotationX:-24}','{y:0,rotationX:4}',.7,'power3.out',t-.25);o=''
        nm=esc(s.get('name','Claude'))
        for i,m in enumerate(s['messages']):
            q=t+.6+i*.7;ft(f'#{p}m{i}',"{opacity:0,scale:.5,y:60,transformOrigin:'100% 100%'}",'{opacity:1,scale:1,y:0}',.34,'back.out(1.8)',q);C('pop',q,-16)
            o+=f'<div class="bub" id="{p}m{i}" style="top:{120+i*150}px">{esc(m)}</div>'
        q=t+.6+len(s['messages'])*.7;ft(f'#{p}y','{opacity:0,y:30}','{opacity:1,y:0}',.2,'power2.out',q-.3)
        return f'<div class="panel chat" id="{p}"><div class="bar"><u></u><u></u><u></u><span>{nm}</span></div>{o}<div class="typ" id="{p}y"><i></i><i></i><i></i></div></div>'
    if k in('compare','list'):
        it=s['pair'] if k=='compare' else s['items'];o='';hh=210 if k=='compare' else 170
        for i,m in enumerate(it):
            q=t+.35+i*(.85 if k=='compare' else .6);bad=k=='compare' and i==0
            ft(f'#{p}c{i}','{opacity:0,z:-600,rotationX:-50,y:160}','{opacity:1,z:0,rotationX:0,y:0}',.5,'expo.out',q);C('whoosh',q+.08,-22,1)
            ft(f'#{p}k{i}','{opacity:0,scale:0}','{opacity:1,scale:1}',.26,'back.out(2.4)',q+.42);C('click' if bad else 'ding',q+.46,-20)
            mark='M15 15l18 18M33 15l-18 18' if bad else 'M14 25l7 7 14-15'
            o+=f'<div class="panel card" id="{p}c{i}" style="top:{740+i*(hh+45)}px;height:{hh}px"><span class="fit">{esc(m)}</span><svg id="{p}k{i}" viewBox="0 0 48 48"><circle cx="24" cy="24" r="22" fill="{RED if bad else "#22a85a"}"/><path d="{mark}" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg></div>'
        return o
    if k=='clock':
        q=t+1.25;J(f"tl.fromTo('#{p}m',{{rotation:0}},{{rotation:1800,duration:1.6,ease:'power2.in'}},{q-1.6:.3f});tl.fromTo('#{p}h',{{rotation:30}},{{rotation:180,duration:1.6,ease:'power2.in'}},{q-1.6:.3f});")
        drop(f'#{p}q',q);C('boom',q,-15);tk=''.join(f'<i style="transform:rotate({a*30}deg) translateY(-236px)"></i>' for a in range(12))
        return f'<div class="face">{tk}<div class="hh" id="{p}h"></div><div class="hh mh" id="{p}m"></div></div><div class="mk"><span class="pl" id="{p}q">{esc(s["mark"])}</span></div>'
    if k=='number':
        q=t+.75;drop(f'#{p}q',q);C('boom',q,-14);return f'<div class="mk big"><span class="pl" id="{p}q">{esc(s["mark"])}</span></div>'
    m=s['comment'];ft(f'#{p}','{y:220,rotationX:-40,opacity:0}','{y:0,rotationX:0,opacity:1}',.5,'back.out(1.2)',t+.2)
    J(f"{{const o={{n:0}},m={json.dumps(m,ensure_ascii=False)},e=document.getElementById('{p}t');tl.fromTo(o,{{n:0}},{{n:m.length,duration:.8,ease:'none',onUpdate(){{e.textContent=m.slice(0,Math.round(o.n))}}}},{t+.8:.3f});tl.to('#{p}s',{{scale:.82,duration:.07,yoyo:true,repeat:1}},{t+1.85:.3f}).to('#{p}s',{{scale:1.1,duration:.35,yoyo:true,repeat:3,ease:'sine.inOut'}},{t+2.3:.3f});}}")
    for i in range(8): C('click',t+.82+i*.1,-25)
    C('click',t+1.87,-14)
    return f'<div class="panel inp" id="{p}"><div><span id="{p}t"></span><b></b></div><div class="send" id="{p}s"><svg viewBox="0 0 24 24" width="56"><path d="M12 20V5M5 11l7-7 7 7" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></div></div>'
POS=[(0,0,0,0),(1500,-300,-900,22),(2800,500,-300,-20),(1300,1900,-1500,16),(-900,1300,-2300,-22),(-2100,-300,-900,20),(-800,-1700,-1800,-16)]
POS=[POS[0]]+R.sample(POS[1:],6)
MIN=dict(cut=2.9,subs=2.8,zoom=2.7,light=2.6,audio=2.8,chat=2.9,compare=3.3,list=3.2,clock=2.9,number=2.4,cta=4.6)
t=0.;sts='';T=[]
for n,s in enumerate(sc):
    words=sum(len(l.split()) for l in s['lines']);land=t+(0 if n==0 else .1)
    d=max(MIN[s['type']],1.5+.3*words)+(0 if n else .2)
    if VO: d=max(d if s['type']!='cta' else 3.2,.15+VO['parts'][n][1]-VO['parts'][n][0]+(1.0 if s['type']=='cta' else .25))
    T.append(t);h='';wi=0
    for l in s['lines']:
        row=''
        for part in re.findall(r'\*[^*]+\*|[^\s*]+',l):
            i=f'w{n}_{wi}';q=land+.05+wi*.14
            if part[0]=='*': row+=f'<span class="pl" id="{i}">{esc(part[1:-1])}</span> ';drop('#'+i,q+.25)
            elif n==0: row+=f'<span class="w" id="{i}">{esc(part)}</span> ';ft('#'+i,'{opacity:%s}'%(1 if wi==0 else .35),'{opacity:1}',.15,'none',wi*.14)
            else: row+=f'<span class="w" id="{i}">{esc(part)}</span> ';ft('#'+i,'{opacity:0,y:70,rotationX:-75}','{opacity:1,y:0,rotationX:0}',.3,'back.out(1.5)',q)
            wi+=1
        h+=f'<div class="ln"><span class="fit">{row}</span></div>'
    x,y,z,r=POS[n];sts+=f'<section class="st" id="S{n}" style="transform:translate3d({x}px,{y}px,{z}px) rotateY({r}deg)"><div class="fl"></div><div class="g">{h}</div>{obj(n,s,land+.1+wi*.07)}</section>'
    t+=d
DUR=round(t,2);MV=.72
HI=30 if VO else 24
if not 14<=DUR<=HI: sys.exit(f'ОШИБКА: длительность {DUR} с, нужно 14-{HI}. Измени число сцен или слов.')
for n in range(1,len(sc)):
    a,b=POS[n-1],POS[n];q=T[n]-.45;cue.append(('whoosh' if n%2 else 'rev',q+.36,-17,1))
    J(f"tl.set('#S{n}',{{visibility:'hidden'}},0).set('#S{n}',{{visibility:'visible'}},{q:.3f}).set('#S{n-1}',{{visibility:'hidden'}},{q+.45:.3f});")
    J(f"tl.fromTo('.world',{{x:{-a[0]},y:{-a[1]},z:{-a[2]}}},{{x:{-b[0]},y:{-b[1]},z:{-b[2]},duration:{MV},ease:'power3.inOut',immediateRender:false}},{q:.3f});tl.fromTo('.rot',{{rotationY:{-a[3]}}},{{rotationY:{-b[3]},duration:{MV},ease:'power3.inOut',immediateRender:false}},{q:.3f});")
    J(f"tl.fromTo('.vp',{{filter:'blur(0px)'}},{{filter:'blur(7px)',duration:.36,ease:'power2.in',immediateRender:false}},{q:.3f}).fromTo('.vp',{{filter:'blur(7px)'}},{{filter:'blur(0px)',duration:.36,ease:'power2.out',immediateRender:false}},{q+.36:.3f});tl.fromTo('.cam',{{z:0}},{{z:-420,duration:.36,ease:'sine.out',immediateRender:false}},{q:.3f}).fromTo('.cam',{{z:-420}},{{z:0,duration:.36,ease:'sine.in',immediateRender:false}},{q+.36:.3f});")
J(f"tl.fromTo('.drift',{{rotationY:-5,rotationX:2.5}},{{rotationY:5,rotationX:-2.5,duration:{DUR/6:.3f},ease:'sine.inOut',yoyo:true,repeat:5}},0);tl.fromTo('#dawn',{{opacity:0}},{{opacity:1,duration:2.4,ease:'sine.inOut'}},{T[-1]-.3:.3f});")
pt=''.join(f'<i class="p" style="width:{(w:=R.choice([5,7,9,12,18]))}px;height:{w}px;background:{R.choice(["#fff",AC,"#ffb08a"])};opacity:{R.uniform(.25,.9):.2f};transform:translate3d({R.randint(-3800,4600)}px,{R.randint(-3000,3600)}px,{R.randint(-3600,300)}px)"></i>' for _ in range(260))
css='''@font-face{font-family:"InterV";src:url('assets/fonts/Inter.ttf');font-weight:100 900}
*{box-sizing:border-box;margin:0}body{background:#05060f;overflow:hidden}#root{position:relative;width:1080px;height:1920px;overflow:hidden;font-family:"InterV";color:#fff}
.bg{position:absolute;inset:0}#night{background:radial-gradient(900px 900px at 50% 42%,B1 0,B2 55%,#05060f 100%)}
#dawn{opacity:0;background:radial-gradient(1700px 1750px at 50% 104%,#ffb45e 0,#ff6f4a 24%,#b83a63 48%,#4b2a6e 74%,#1b1c47 100%)}
.vp{position:absolute;inset:0;perspective:1500px;perspective-origin:50% 42%}.cam,.drift,.rot,.world{position:absolute;inset:0;transform-style:preserve-3d}
.st{position:absolute;left:0;top:0;width:1080px;height:1920px;perspective:1500px;perspective-origin:50% 42%}.p{position:absolute;left:540px;top:960px;border-radius:50%}
.fl{position:absolute;left:-1160px;top:900px;width:3400px;height:1500px;transform:rotateX(80deg);background:repeating-linear-gradient(90deg,rgba(190,200,255,.42) 0 4px,transparent 4px 170px),repeating-linear-gradient(0deg,rgba(190,200,255,.42) 0 4px,transparent 4px 170px);-webkit-mask:radial-gradient(1500px 720px at 50% 50%,#000,transparent)}
.g{position:absolute;left:110px;top:265px;width:810px;height:420px;display:flex;flex-direction:column;justify-content:center;text-align:center;perspective:1200px}
.ln{white-space:nowrap;font-weight:900;font-size:112px;line-height:1.16;letter-spacing:-.03em}.fit{display:inline-block;white-space:nowrap}.w,.pl{display:inline-block}.w{text-shadow:0 10px 34px rgba(0,0,0,.55)}
.pl{background:#ff3b2f;box-shadow:12px 12px 0 AC;padding:0 30px 6px;margin:4px 0 14px}
.panel{position:absolute;left:110px;width:800px;background:rgba(10,12,26,.95);border:4px solid #fff;box-shadow:16px 16px 0 AC;border-radius:22px;overflow:hidden}
.bar{height:72px;border-bottom:3px solid rgba(255,255,255,.18);display:flex;align-items:center;gap:12px;padding:0 26px;font-size:36px;font-weight:700}.bar u{width:18px;height:18px;border-radius:50%;background:#ff3b2f}.bar u+u{background:#ffb02e}.bar u+u+u{background:#3ecf6a}.bar span{margin-left:14px}
.strip{position:absolute;left:120px;top:900px;width:790px;height:200px}.b{position:absolute;top:0;height:100%;border-radius:14px;overflow:hidden;border:2px solid #05060f;box-shadow:0 18px 30px rgba(0,0,0,.5)}.b.s{background:AC;display:flex;align-items:center;justify-content:space-evenly;padding:0 6px}.b.s i{width:6px;border-radius:3px;background:#fff}.b.x{background:repeating-linear-gradient(45deg,#ff3b2f 0 12px,#8e1b17 12px 24px)}
.vid2{top:740px;height:510px}.fr{position:absolute;inset:0;background:linear-gradient(135deg,AC,B1);transform-origin:50% 38%}.hd{position:absolute;left:316px;top:80px;width:160px;height:190px;border-radius:80px;background:#ffd9b8}.bd{position:absolute;left:206px;top:290px;width:380px;height:300px;border-radius:150px 150px 0 0;background:#f4f5ff}.lamp{position:absolute;inset:0;background:radial-gradient(420px 420px at 20% 20%,#ffe9a8,transparent)}.dk{position:absolute;inset:0;background:#03040a}.rec{position:absolute;right:28px;top:22px;font-size:38px;font-weight:800;background:#ff3b2f;padding:4px 18px;border-radius:10px}
.cap{position:absolute;left:0;right:0;bottom:36px;text-align:center}.cap u{display:inline-block;text-decoration:none;background:#ffdd3c;color:#0a0c1a;font-size:84px;font-weight:900;padding:2px 30px 8px;border-radius:16px}
.eqp{top:790px;height:400px;display:flex;align-items:center;justify-content:space-between;padding:0 36px}.eqp i{width:14px;height:96px;border-radius:7px}
.chat{top:740px;height:560px}.bub{position:absolute;right:30px;background:AC;border-radius:34px 34px 8px 34px;padding:26px 34px;font-size:50px;font-weight:700;white-space:nowrap}.typ{position:absolute;left:30px;bottom:30px;background:#2b3050;border-radius:34px 34px 34px 8px;padding:26px;display:flex;gap:16px}.typ i{width:22px;height:22px;border-radius:50%;background:#fff}
.card{display:flex;align-items:center;justify-content:space-between;padding:0 30px 0 36px;font-size:60px;font-weight:800;letter-spacing:-.02em}.card svg{width:92px;height:92px;flex:none}
.face{position:absolute;left:255px;top:750px;width:520px;height:520px;border-radius:50%;background:#0d1230;border:10px solid #fff;box-shadow:16px 16px 0 AC}.face>i{position:absolute;left:245px;top:236px;width:10px;height:28px;background:#fff;border-radius:5px}.hh{position:absolute;left:241px;bottom:250px;width:18px;height:140px;border-radius:9px;background:#fff;transform-origin:50% 100%}.mh{height:200px;background:#ffb02e}
.mk{position:absolute;left:0;width:1030px;top:880px;text-align:center;font-size:200px;line-height:1.1;font-weight:900;white-space:nowrap}.mk.big{top:780px;font-size:330px}
.inp{top:800px;height:170px;border-radius:85px;display:flex;align-items:center;justify-content:space-between;padding:0 24px 0 48px;font-size:52px;font-weight:700;white-space:nowrap}.inp b{display:inline-block;width:5px;height:60px;background:#fff;vertical-align:middle;margin-left:4px}.send{width:112px;height:112px;border-radius:50%;background:#ff3b2f;display:flex;align-items:center;justify-content:center;flex:none}
#vig{background:radial-gradient(1000px 1300px at 50% 45%,transparent 55%,rgba(0,0,0,.5))}'''
css=re.sub(r'\bB1\b',B1,css);css=re.sub(r'\bB2\b',B2,css);css=re.sub(r'\bAC\b',AC,css)
tree=lambda c:f'<div class="vp"><div class="cam"><div class="drift"><div class="rot"><div class="world">{c}</div></div></div></div></div>'
page=f'''<!doctype html><html lang="ky"><head><meta charset="utf-8"><title>{esc(story['title'])}</title><script src="assets/gsap.min.js"></script><style>{css}</style></head><body><div id="root" data-composition-id="main" data-start="0" data-duration="{DUR}" data-width="1080" data-height="1920"><div class="bg" id="night"></div><div class="bg" id="dawn"></div>{tree(pt)}{tree(sts)}<div class="bg" id="vig"></div><audio id="mix" class="clip" src="assets/mix.wav" data-start="0" data-duration="{DUR}" data-track-index="2" data-volume="1"></audio></div><script>
window.__timelines=window.__timelines||{{}};const tl=gsap.timeline({{paused:true}});
const fit=()=>document.querySelectorAll('.fit').forEach(e=>{{const m=e.closest('.card')?600:800;e.parentElement.style.fontSize='';const w=e.offsetWidth;if(w>m)e.parentElement.style.fontSize=parseFloat(getComputedStyle(e.parentElement).fontSize)*m/w+'px'}});fit();document.fonts.load('900 100px InterV','өүң').then(fit);
{chr(10).join(js)}
window.__timelines['main']=tl;</script></body></html>'''
open(W+'/index.html','w').write(page)
shutil.copy(SK+'clean-premium/template/a/Inter.ttf',W+'/assets/fonts/Inter.ttf')
if not os.path.exists(W+'/assets/gsap.min.js'):
    subprocess.run('npm pack gsap@3.15.0 --silent && tar xzf gsap-3.15.0.tgz package/dist/gsap.min.js && mv package/dist/gsap.min.js assets/ && rm -r package gsap-3.15.0.tgz',shell=True,cwd=W,check=True)
# звук
SR=48000;N=int(DUR*SR);mid=MUSIC[story['music']];mp=f'{W}/m{mid}.mp3'
if not os.path.exists(mp): subprocess.run(['curl','-fsS','-m','90','-o',mp,f'https://assets.mixkit.co/music/{mid}/{mid}.mp3'],check=True)
def ld(p,af='anull',ss=0,d=None):
    c=['ffmpeg','-v','error','-ss',str(ss)]+(['-t',str(d)] if d else [])+['-i',p,'-af',af,'-ac','2','-ar',str(SR),'-f','f32le','-']
    return np.frombuffer(subprocess.run(c,capture_output=True,check=True).stdout,np.float32).reshape(-1,2).copy()
ms=ld(mp,ss=20,d=DUR)[:N];M=np.zeros((N,2),np.float32);M[:len(ms)]=ms*10**(-19/20)/np.sqrt((ms**2).mean())
tt=np.arange(N)/SR;M*=np.interp(tt,[0,.05,DUR-1.1,DUR],[0,1,1,0])[:,None]
L=SK+'ghost-editor/library/sfx/cc0-';K=SK+'clean-premium/template/a/sfx/';F=dict(thud=K+'thud.wav',click=K+'click.wav',pop=K+'pop.wav',ding=K+'ding.wav',whoosh=K+'whoosh.wav',rev=L+'whoosh-reverse.wav',boom=L+'deep-boom.wav',flip=L+'paper-flip.wav')
X=np.zeros((N+SR*4,2),np.float32);S={k:(lambda a:a/np.abs(a).max())(ld(v)) for k,v in F.items()}
for k,at,db,pk in cue:
    s=S[k];i=int(at*SR)-(int(np.abs(s).max(1).argmax()) if pk else 0)
    if i<0: s=s[-i:];i=0
    s=s[:len(X)-i];X[i:i+len(s)]+=s*10**((db+5)/20)
V=0
if VO:
    v=ld(VO['file'],'highpass=f=70,acompressor=threshold=-22dB:ratio=2.5:attack=8:release=120:makeup=2,loudnorm=I=-15.5:TP=-2:LRA=8');V=np.zeros((N,2),np.float32);f=480
    for (a,b),q in zip(VO['parts'],T):
        p=v[int(a*SR):int(b*SR)].copy();p[:f]*=np.linspace(0,1,f)[:,None];p[-f:]*=np.linspace(1,0,f)[:,None];i=int((q+.15)*SR);p=p[:N-i];V[i:i+len(p)]+=p
    e=np.convolve(np.abs(V).max(1),np.ones(9600)/9600,'same');M*=(.28*(1-.4*np.clip(e/.05,0,1)))[:,None];X*=.45
sf.write(W+'/raw.wav',M+X[:N]+V,SR,subtype='FLOAT')
subprocess.run(['ffmpeg','-v','error','-y','-i',W+'/raw.wav','-af','loudnorm=I=-14:TP=-1.5:LRA=9,alimiter=limit=0.8:level=0','-ar','48000',W+'/assets/mix.wav'],check=True)
json.dump(dict(dur=DUR,starts=[round(x,2) for x in T]),open(W+'/times.json','w'));print('длительность',DUR,'сцены',[round(x,2) for x in T],flush=True)
if '--no-render' in sys.argv: sys.exit()
env=dict(os.environ,HYPERFRAMES_NO_TELEMETRY='1',DO_NOT_TRACK='1')
r=subprocess.run(['node',SK+'hyperframes/scripts/plugin-cli.mjs','render','--quality','high','-o',OUT],cwd=W,env=env,capture_output=True,text=True)
if r.returncode or not os.path.exists(OUT): sys.exit('РЕНДЕР НЕ УДАЛСЯ\n'+(r.stdout+r.stderr)[-2500:])
ends=T[1:]+[DUR];pts=[x for a,b in zip(T,ends) for x in(a+(b-a)*.35,b-.5)]
for i,x in enumerate(pts): subprocess.run(['ffmpeg','-v','error','-y','-ss',f'{x:.2f}','-i',OUT,'-frames:v','1','-vf','scale=300:-1',f'{W}/c{i:02d}.png'],check=True)
subprocess.run(['ffmpeg','-v','error','-y','-i',W+'/c%02d.png','-frames:v','1','-vf',f'tile={len(sc)}x2',os.path.dirname(OUT)+'/check.jpg'],check=True)
for i in range(len(pts)): os.remove(f'{W}/c{i:02d}.png')
print('готово',OUT,round(os.path.getsize(OUT)/1e6,1),'МБ')
