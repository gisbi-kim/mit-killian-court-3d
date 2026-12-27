from pathlib import Path
from playwright.sync_api import sync_playwright
from hashlib import sha256
import sys, time
file=Path(sys.argv[1] if len(sys.argv)>1 else 'docs/index.html').resolve()
errors=[]
def start(size,mobile=False):
 ctx=b.new_context(viewport={'width':size[0],'height':size[1]},has_touch=mobile,is_mobile=mobile,reduced_motion='reduce' if mobile else 'no-preference')
 p=ctx.new_page()
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda m:errors.append(m.text[:900]) if m.type=='error' else None)
 p.on('request',lambda r:errors.append(r.url[:130]) if r.url.startswith('http') else None)
 ctx.set_offline(True)
 p.goto(file.as_uri())
 p.wait_for_selector('#intro',state='detached',timeout=30000)
 return p
def snap(fn='',delay=430):
 p.wait_for_timeout(delay)
 data=p.screenshot(path=fn+'.png' if fn else None)
 return sha256(data).hexdigest()
def press(k):return p.locator('#'+k).get_attribute('aria-pressed')=='true'
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',headless=True,args=['--enable-unsafe-swiftshader','--enable-webgl'])
 p=start((1500,960));first=snap('hero');assert not errors,errors
 print('Offline launch PASS')
 p.click('#person');a=snap('empty');assert first!=a and not press('person')
 p.click('#compare');assert p.is_visible('#source') and p.locator('#source img').evaluate('i=>i.naturalWidth')==967 and p.locator('#source img').evaluate('i=>i.naturalHeight')==1626
 p.keyboard.press('Escape');assert not p.is_visible('#source')
 p.keyboard.press('p');snap('',1650);assert press('person')
 print('Portrait toggle and Vision Pro photo PASS')
 p.mouse.move(700,500);p.mouse.down();p.mouse.move(1013,420,steps=3);p.mouse.up()
 c=snap();assert c!=first
 p.mouse.wheel(0,-440);assert c!=snap()
 p.keyboard.down('w');d=snap('',720);p.keyboard.up('w');assert d!=c
 print('Drag, zoom, walk PASS')
 for k in [1,2,3]:
  p.click('[data-id="'+str(k)+'"]');assert press('spin')==False
  p.wait_for_timeout(2390 if k==3 else 2070)
  assert p.get_attribute('[data-id="'+str(k)+'"]','aria-pressed')=='true'
  print('Preset',k,snap('angle'+str(k),350)[:10])
 p.click('#spin')
 assert press('spin') and snap()!=snap()
 p.click('#spin');assert not press('spin')
 p.mouse.move(334,508);p.mouse.down();p.mouse.move(1432,500,steps=4);p.mouse.up()
 snap('orbited',760)
 p.click('#reset');p.wait_for_timeout(2650)
 assert p.get_attribute('[data-id="0"]','aria-pressed')=='true'
 p.click('#full');p.wait_for_function('!!document.fullscreenElement')
 p.keyboard.press('f');p.wait_for_function('!document.fullscreenElement')
 print('Orbit, reset, fullscreen PASS')
 p.close()
 p=start((390,844),True)
 a=snap('touch');cdp=p.context.new_cdp_session(p)
 def touch(name,pts):
  cdp.send('Input.dispatchTouchEvent',{'type':name,'touchPoints':[dict(x=x,y=y,id=i) for i,(x,y) in enumerate(pts)]})
 touch('touchStart',[(70,449)]);touch('touchMove',[(255,463)]);touch('touchEnd',[])
 b1=snap();assert b1!=a
 touch('touchStart',[(123,438),(210,438)]);touch('touchMove',[(60,438),(310,438)]);touch('touchEnd',[])
 assert snap()!=b1
 p.tap('#person');assert not press('person')
 p.tap('[data-id="1"]');p.tap('[data-id="0"]')
 for w,h in [(320,636),(390,844),(560,845),(650,480),(800,650),(870,666),(1030,700),(1050,700),(1220,840)]:
  p.set_viewport_size({'width':w,'height':h})
  issue=p.evaluate('''()=>{let r=s=>document.querySelector(s).getBoundingClientRect();return r('.brand').right>=r('.tools').left||r('nav').left<0||r('nav').right>innerWidth|| (r('nav').top<r('.ctrl').bottom-2&&r('.ctrl').width>0&&r('nav').right>r('.ctrl').left)}''')
  if issue:print('layout issue',w,h)
 print('Touch pan, pinch, buttons PASS, errors:',errors)
 assert not errors
 b.close()
