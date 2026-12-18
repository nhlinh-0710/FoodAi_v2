"""Run only against a private disposable FoodAI v2 QA database. Requires httpx."""
from concurrent.futures import ThreadPoolExecutor
from datetime import date, timedelta
from pathlib import Path
import json,os,time,uuid,secrets,statistics
import httpx

assert __debug__ and os.environ.get('FOODAI_QA')=='private-v2-test'
base='http://127.0.0.1:8092/api/v1/'
def new():
    return httpx.Client(base_url=base,trust_env=False,timeout=45)
def call(c,path,data=None,method=None,allow=(200,201,204),**opts):
    if path in ("me/profile", "me/goals", "me/settings", "me/workspace") and "headers" not in opts:
        opts["headers"]={"If-Match": '"'+str(call(c,"me")["revision"])+'"'}
    r=c.request(method or ('POST' if data is not None or 'files' in opts else 'GET'),path,json=data,**opts)
    if r.status_code not in allow:
        raise AssertionError((path,r.status_code,r.text[:275] if not r.is_success else 'unexpected success'))
    if not r.is_success or not r.content: return r.status_code
    d=r.json()
    return d['data'] if isinstance(d,dict) and 'success'in d and 'data'in d else d
def report(label,*values):
    print('PASS',label,*values,flush=True)
def login(auth):
    c=new()
    tok=call(c,'auth/login',auth)['accessToken']
    c.headers.update({'Authorization':'Bearer '+tok})
    return c
def key(version=None):
    h={'Idempotency-Key':str(uuid.uuid4())}
    if version:h['If-Match']='"'+version+'"'
    return h
def adminpath(resource):return 'admin/'+resource
def change(path,body):
    return call(a,path,body,'PATCH',headers=key(call(a,path)['version']))
def create():
    auth=dict(email='qa-'+secrets.token_hex(6)+'@example.test',password='w7'+secrets.token_hex(18))
    call(new(),'auth/register',dict(fullName='FoodAI QA',**auth))
    return login(auth)
def confirm(c,items,h):
    return call(c,'diary/confirm',dict(meal=dict(mealType='LUNCH',eatenAt=today+'T04:45:00Z',items=items),reviews=[]),headers=h)
def concurrent(fn):
    with ThreadPoolExecutor(max_workers=2) as pool:return list(pool.map(fn,range(2)))
def summary():
    return call(u,'diary/daily-summary')
if __name__=='__main__':
    a=login(dict(email=os.environ['QA_ADMIN'],password=os.environ['QA_ADMIN_PASSWORD']))
    u,v=create(),create()
    assert call(a,'me')['user']['role']=='ADMIN'
    uid=call(u,'me')['user']['id']
    assert call(new(),'me',allow=(401,))==401
    assert call(u,'admin/users',allow=(403,))==403
    invalid=new()
    invalid.headers['Authorization']=u.headers['Authorization'][:-9]+'corrupted'
    call(invalid,'me',allow=(401,))
    report('AT21/30 RBAC and invalid signature')
    today=summary()['todayDate']
    prev=str(date.fromisoformat(today)-timedelta(days=1))
    profile=dict(ageYears=28,heightCm=165,weightKg=60,biologicalSex='FEMALE',activityLevel='LIGHT')
    call(u,'me/profile',profile,'PATCH')
    call(u,'me/goals',dict(goalType='MAINTAIN'),'PUT',allow=(400,))
    call(u,'me/goals',dict(goalType='MAINTAIN',eligibilityConfirmed=True),'PUT')
    assert summary()['goalConfigured'] and not call(u,'diary/daily-summary?date='+prev)['goalConfigured']
    report('AT02/12 effective dates and eligibility')
    known=dict(foodId=1,variantId=1,consumedGrams=100)
    unknown=dict(foodId=2,variantId=17,consumedGrams=100)
    assert call(u,'nutrition/preview',dict(items=[known]))['items'][0]['nutrition']['caloriesKcal']==276
    confirm(u,[unknown],key())
    assert summary()['diaryCompleteness']=='UNKNOWN'
    h=key()
    both=concurrent(lambda i:confirm(u,[known],h))
    assert both[0]['id']==both[1]['id']
    day=summary()
    assert day['diaryCompleteness']=='PARTIAL' and day['recordedItemCount']==2 and day['consumedCaloriesKcal']==276,day
    report('AT07/13/25/26 simultaneous confirm, unknown and partial',day['consumedCaloriesKcal'])
    meal='diary/meals/'+str(both[0]['id'])
    call(v,meal,allow=(403,404))
    assert call(v,'diary/daily-summary')['recordedItemCount']==0
    photo=(Path(__file__).resolve().parents[1]/'fixtures/pho.png').read_bytes()
    link=call(u,'images/upload',files={'file':('meal.png',photo,'image/png')})['secureUrl']
    assert u.get("http://127.0.0.1:8092"+link).status_code==200
    other=v.get("http://127.0.0.1:8092"+link)
    assert other.status_code in (403,404),(other.status_code,other.text[:160] if not other.is_success else "Unexpected access")
    report('AT31 account isolation for meals and photos')
    e=call(u,'images/upload',files={'file':('bad.png',photo[:12],'image/png')},allow=(400,415,422))
    f=call(u,'images/upload',files={'file':('big.png',photo+b'0'*(12*1024**2),'image/png')},allow=(413,))
    call(u,'images/upload',files={'file':('truncated.webp',b'RIFF0000WEBP','image/webp')},allow=(400,415,422))
    call(u,'images/upload',files={'file':('spoof.jpg',photo,'image/jpeg')},allow=(400,415,422))
    report('AT32/33 truncated PNG, fake WebP, MIME mismatch and oversized',e,f)
    rec=call(u,'recommendations/eat-out',dict(date=today,limit=3))
    assert rec['context']['consumedCaloriesKcal']==276 and rec['recommendations']
    for endpoint in ('recommendations/next-meal','recommendations/cook-home/dish'):
        res=call(u,endpoint,dict(date=today,**({'recipeId':1,'people':2,'allowUnverifiedCost':True} if 'dish' in endpoint else {'limit':4})))
        assert '276' in str(res),list(res)
    chat=call(u,'chat/food-assistant',dict(message='Tổng calo hôm nay?',contextDate=today))
    assert '276' in chat['reply'] and chat['source']=='FOODAI_LOCAL_DATA',chat
    dishes=call(u,'chat/food-assistant',dict(message='Gợi ý nên ăn gì?',contextDate=today))
    assert dishes['suggestedDishes'] and set(dishes['suggestedDishes'])==set(x['variantNameVi'] for x in rec['recommendations']),dishes
    report('AT11/14/20 context, recommendations, assistant',chat['source'])
    def cook(n,stock=None):
        return call(u,'recommendations/cook-home/dish',dict(recipeId=1,people=n,pantry=stock or [],allowUnverifiedCost=True))
    first=cook(1)['ingredients'][0]
    second=cook(2)['ingredients'][0]
    stocked=cook(2,[dict(ingredientKey=first['ingredientKey'],quantity=first['requiredQuantity'],unit=first['unit'])])['ingredients'][0]
    assert first['requiredQuantity']*2==second['requiredQuantity'] and stocked['toBuyQuantity']==first['requiredQuantity']
    assert stocked['estimatedCostVnd']['lower']<second['estimatedCostVnd']['lower']
    report('AT16/17 pantry, servings, shopping cost',first['requiredQuantity'],second['requiredQuantity'],stocked['toBuyQuantity'])
    plan=dict(recipeId=1,people=2,revision=0,pantry=[],checked=[])
    invalid_item=dict(ingredientKey=first['ingredientKey'],unit='INVALID',quantity=1)
    call(u,'kitchen',dict(plan,pantry=[invalid_item]),'PUT',allow=(400,))
    assert call(u,'kitchen',plan,'PUT')['revision']==1
    call(u,'kitchen',plan,'PUT',allow=(409,))
    call(v,'kitchen/1?revision=1',method='DELETE',allow=(409,))
    assert len(call(u,'kitchen'))==1
    call(u,'kitchen/1?revision=1',method='DELETE')
    assert not call(u,'kitchen')
    report('kitchen unit validation, version conflict, isolation and deletion')
    call(u,'me/profile',dict(allergies=[dict(key='shellfish',label='Giáp xác')],allergyDeclarationStatus='HAS_ALLERGIES'),'PATCH')
    safe=call(u,'discovery/gacha',{'mode':'ALL'})
    assert safe['allergyContext'] and (not safe.get('dish') or all(t not in str(safe['dish']).lower() for t in ('tôm','shrimp','crab')))
    report('AT19 shellfish context and sampled result',safe['status'],safe['poolSize'])
    foodpath='admin/foods/1'
    before=call(a,foodpath)
    call(u,foodpath,dict(nameVi="forbidden"),'PATCH',headers=key(before['version']),allow=(403,))
    call(a,foodpath,dict(ownerId=uid),'PATCH',headers=key(before['version']),allow=(400,))
    call(a,foodpath,dict(catalogStatus='ARCHIVED'),'PATCH',headers=key(before['version']),allow=(409,))
    assert call(a,foodpath)['nameVi']==before['nameVi']
    assert not call(a,'admin/foods',params={'q':"innocent name' OR '1'='1"})['items']
    probe=new()
    reg=probe.post('auth/register',json=dict(fullName='QA',role='ADMIN',password='T8'+secrets.token_hex(10),email=secrets.token_hex(10)+'@example.test'))
    assert reg.status_code in (201,400)
    if reg.status_code==201: assert call(a,'admin/users/'+str(reg.json()['id']))['role']=='USER'
    report('metadata allowlist, role injection, literal query, model archive guard')
    try:
        change(foodpath,dict(nameVi=before['nameVi']+' QA'))
        assert call(u,'foods/1/variants')['foodNameVi']==before['nameVi']+' QA'
    finally:
        if call(a,foodpath)['nameVi']!=before['nameVi']:change(foodpath,dict(nameVi=before['nameVi']))
    pp='admin/portions/1'
    grams=call(a,pp)['grams']
    try:
        change(pp,dict(grams=grams+1))
        assert call(u,'foods/1/variants')['foodPortions'][0]['grams']==grams+1
    finally:
        if call(a,pp)['grams']!=grams:change(pp,dict(grams=grams))
    report('AT22/23 food and portion synchronization')
    path='admin/variants/1' 
    ref=call(a,path)
    original=ref['caloriesKcal']
    assert original==276
    try:
        headers=key(ref['version'])
        changeBody={'caloriesKcal':original+1}
        firstPatch=call(a,path,changeBody,'PATCH',headers=headers)
        secondPatch=call(a,path,changeBody,'PATCH',headers=headers)
        assert firstPatch['dataQuality']=='ESTIMATED'
        assert firstPatch['version']==secondPatch['version']
        updated=call(u,'nutrition/preview',dict(items=[known]))['items'][0]['nutrition']['caloriesKcal']
        assert updated==277 and summary()['consumedCaloriesKcal']==276
        assert call(u,meal)['items'][0]['nutrition']['caloriesKcal']==276
        report('AT22/23/24/25 catalog visibility, snapshot and replay',updated)
        def edit(i):
            return a.patch(path,json={'caloriesKcal':original+i+2},headers=key(firstPatch['version'])).status_code
        result=sorted(concurrent(edit))
        assert result[0]==200 and result[1] in (409,412),result
        report('AT26/27 stale edit rejected',result)
    finally:
        if call(a,path)['caloriesKcal']!=original:change(path,{k:ref[k] for k in ('caloriesKcal','dataQuality','verificationStatus','nutritionSource')})
        assert call(a,path)['caloriesKcal']==original
    userpath='admin/users/'+str(uid)
    try:
        change(userpath,{'status':'SUSPENDED'})
        call(u,'me',allow=(401,403))
    finally:
        change(userpath,{'status':'ACTIVE'})
    call(u,'me',allow=(401,))
    report('AT28 suspension invalidates old session after reactivation')
    aid=call(a,'me')['user']['id']
    mypath='admin/users/'+str(aid)
    assert len([x for x in call(a,'admin/users?size=100')['items'] if x['role']=='ADMIN'])==1
    result=call(a,mypath,dict(role='USER'),'PATCH',headers=key(call(a,mypath)['version']),allow=(400,403,409,422))
    assert call(a,'me')['user']['role']=='ADMIN'
    report('AT29 sole admin protected',result)
    call(v,'session/logout',{},'POST')
    call(v,'me',allow=(401,))
    report('AT01 logout invalidates JWT')
