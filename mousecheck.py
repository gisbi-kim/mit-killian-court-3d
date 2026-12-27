from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='chrome',args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':860,'height':610},has_touch=True,reduced_motion='reduce')
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(Path('qa.html').resolve().as_uri())
 p.wait_for_selector('#intro',state='detached',timeout=35000)
 def state():
  return p.evaluate('''()=>{const m=qa.cam.matrixWorld.elements;return [-m[8],-m[9],-m[10],qa.cam.fov]}''')
 def drag(x,y):
  p.mouse.move(400,300);p.mouse.down();p.mouse.move(400+x,300+y);p.mouse.up()
 for x,y in [(125,0),(-125,0),(0,-90),(0,90)]:
  p.evaluate('qa.show(0)'); drag(x,y)
  p.wait_for_function('Math.abs(qa.get().yaw)+Math.abs(qa.get().pitch)>0.09')
  a=state();print('drag',x,y,[round(v,3) for v in a]);assert a[0]*x-a[1]*y>0
 p.evaluate('qa.show(0)')
 c=p.context.new_cdp_session(p)
 for k,pt in [('touchStart',[(400,300)]),('touchMove',[(510,236)]),('touchEnd',[])]:
  c.send('Input.dispatchTouchEvent',{'type':k,'touchPoints':[{'x':x,'y':y} for x,y in pt]})
 p.wait_for_function('qa.get().yaw>0.1');a=state();assert a[0]<0 and a[1]<0
 print('touch unchanged',a)
 p.mouse.wheel(0,-200);p.wait_for_function('qa.cam.fov<64')
 print('wheel zoom in',state()[3])
 p.evaluate('qa.show(3)');drag(120,-40);p.wait_for_function('qa.get().yaw<-.45');assert p.evaluate('qa.get().pitch>-.633')
 print('orbit ok', errors);assert not errors
 b.close()
