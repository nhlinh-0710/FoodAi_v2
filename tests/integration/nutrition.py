"""Exercise the live preview without writing any diary data."""
import os
import httpx
from decimal import Decimal, ROUND_HALF_UP
if not __debug__ or os.environ.get('FOODAI_QA')!='private-v2-test':raise SystemExit('Use a private QA stack.')
c=httpx.Client(base_url='http://127.0.0.1:8092/api/v1/',trust_env=False,timeout=25)
token=c.post('auth/login',json=dict(email=os.environ['QA_USER'],password=os.environ['QA_PASSWORD'])).json()['accessToken']
c.headers['Authorization']='Bearer '+token
def read(path):
 r=c.get(path);r.raise_for_status();data=r.json();return data.get('data',data)
before=read('diary/daily-summary')['recordedItemCount']
def preview(**kw):
 args={'foodId':1,'variantId':1,**kw}
 r=c.post('nutrition/preview',json=dict(items=[args]))
 if r.status_code in (400,422):return None
 r.raise_for_status()
 item=r.json()['data']['items'][0]
 return None if item.get('error') else item
for case in [dict(consumedGrams=0),dict(consumedGrams=-1),dict(consumedGrams=5000.01),dict(consumedGrams=100,portionKey='MEDIUM'),dict(portionKey='SMALL',quantity=21),dict(portionKey='MEDIUM',quantity=0),dict(variantId=17,consumedGrams=100)]:
 assert preview(**case) is None,case
 print('REJECTED',case)
catalog=read('foods/1/variants')
for v in catalog['variants'][:2]:
 for part in v['portions']:
  for qty in (1,1.5):
   item=preview(variantId=v['id'],portionKey=part['portionKey'],quantity=qty)
   grams=(Decimal(str(part['grams']))*Decimal(str(qty))).quantize(Decimal('0.01'),rounding=ROUND_HALF_UP)
   kcal=(grams*Decimal(str(v['caloriesPer100gKcal']))/100).quantize(Decimal('0.01'),rounding=ROUND_HALF_UP)
   assert grams==Decimal(str(item['grams'])) and kcal==Decimal(str(item['nutrition']['caloriesKcal']))
   print('MATCH',v['id'],part['portionKey'],qty,grams,kcal)
for gram,expected in [(123.45,340.72),(100,276),(5000,13800)]:
 assert preview(consumedGrams=gram)['nutrition']['caloriesKcal']==expected
 print('MATCH GRAMS',gram,expected)
unknown=preview(foodId=2,variantId=17,consumedGrams=100)
assert unknown['nutrition'] is None
assert read('diary/daily-summary')['recordedItemCount']==before
print('UNKNOWN preserved. Preview did not change diary.')
