from playwright.sync_api import sync_playwright
from pathlib import Path
html=(Path(__file__).resolve().parents[1] / 'play-offline.html').read_text()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']);
 for width,height in [(960,540),(844,390),(390,844)]:
  pg=b.new_page(viewport={'width':width,'height':height},has_touch=width<900); errors=[];pg.on('pageerror',lambda e:errors.append(str(e)));pg.set_content(html,wait_until='domcontentloaded');pg.click('#start');pg.click('#missionAction');pg.click('#missionAction');pg.wait_for_timeout(150)
  assert pg.locator('#gear').inner_text()=='1'; pg.locator('[data-shift="up"]').click();assert pg.locator('#gear').inner_text()=='2';pg.locator('[data-shift="down"]').click();assert pg.locator('#gear').inner_text()=='1'
  pg.keyboard.down('w');pg.wait_for_timeout(1200);pg.keyboard.up('w'); assert pg.evaluate('m.drive.speed')>.2
  pg.locator('[data-shift="-1"]').click(); assert pg.locator('#gear').inner_text()=='1';assert 'Brake' in pg.locator('#shiftStatus').inner_text()
  pg.keyboard.down('s');pg.wait_for_timeout(1100);pg.keyboard.up('s');pg.locator('[data-shift="-1"]').click();assert pg.locator('#gear').inner_text()=='R';pg.locator('[data-shift="0"]').click();assert pg.locator('#gear').inner_text()=='N';pg.locator('[data-shift="1"]').click();assert pg.locator('#gear').inner_text()=='1';pg.keyboard.press('q');assert pg.locator('#gear').inner_text()=='2';pg.keyboard.press('z');assert pg.locator('#gear').inner_text()=='1';
  print(width,height,'passed',errors,flush=True);assert not errors;pg.close()
 b.close()
