"""Audit each visible Eat-Out candidate on the unchanged 20-food seed, before and after changing constraints."""
import os, re, unicodedata
if not __debug__ or os.getenv('FOODAI_QA') != 'private-v2-test':
    raise SystemExit('Requires a private disposable v2 stack')
from live import create, call

def fold(text):
    return ''.join(ch for ch in unicodedata.normalize('NFD',text.lower()) if not unicodedata.combining(ch)).replace('đ','d')

def catalog(meal="LUNCH", **options):
    rows=[]
    for offset in range(0,101,12):
        result=call(client,'recommendations/eat-out',dict(mealType=meal,limit=12,offset=offset,**options))
        total=result['totalEligibleCount']
        if offset == 0: expected=total
        assert total == expected and result['mealType']==meal and result['allergyDisclaimerVi']
        page=result['recommendations']
        assert len(page)==min(12,total)
        rows.extend(page[:total-offset])
        if len(rows)>=total: break
    assert len(rows)==total==len({row['variantId'] for row in rows})
    for r in rows:
        assert r['primaryReasonVi'] and r['reasons'] and r['dataQuality'] and r['portionGrams']>0
        assert r['foodId'] not in options.get('excludedFoodIds',[])
        if 'maxBudgetVnd' in options:
            assert r['budgetStatus']=='WITHIN_BUDGET' and r['referencePriceVnd']['max']<=options['maxBudgetVnd']
    return rows

client=create()
try:
    for meal in ['BREAKFAST','LUNCH','DINNER','SNACK']:
        all_dishes=catalog(meal)
        assert len({r['foodId'] for r in all_dishes})==20
        excluded=[r['foodId'] for r in all_dishes[:5]]
        filtered=catalog(meal,excludedFoodIds=excluded)
        assert {r['foodId'] for r in filtered}==set(range(1,21))-set(excluded)
        assert not catalog(meal,excludedFoodIds=list(range(1,21)))
        budgets=[1,25000,35000,120000]
        counts=[len(catalog(meal,maxBudgetVnd=b)) for b in budgets]
        assert counts==sorted(counts) and counts[0]==0<counts[1]<counts[-1]
        print('PASS',meal,'full pool',len(all_dishes),'after excluding top five foods',len(filtered),'budget counts',counts)
    base=catalog()
    def names(rows):return [fold(r['baseFoodNameVi']+' '+r['variantNameVi']) for r in rows]
    for key,label,pattern in [('egg','Trứng',r'\b(trung|op la)\b'),('shellfish','Giáp xác',r'\b(tom|cua|ghe|ngheu|hai san)\b')]:
        assert any(re.search(pattern,n) for n in names(base))
        call(client,'me/profile',dict(allergyDeclarationStatus='HAS_ALLERGIES',allergies=[dict(key=key,label=label)]),'PATCH')
        pool=catalog()
        assert pool and all(r['allergyNoticeVi'] for r in pool)
        assert not [n for n in names(pool) if re.search(pattern,n)]
        print('PASS',key,'keyword exclusions and allergy warnings across',len(pool),'ranked candidates')
    call(client,'me/profile',dict(allergyDeclarationStatus='NONE_DECLARED',allergies=[],preferences=[dict(key='vegetarian',label='Ăn chay')]),'PATCH')
    veg=catalog()
    assert veg and not [n for n in names(veg) if not re.search(r'\b(chay|khong nhan|banh mi khong)\b',n)], names(veg)
    print('PASS vegetarian selection based on catalog names:',names(veg))
    call(client,'me/profile',dict(preferences=[]),'PATCH')
    assert [r['variantId'] for r in catalog()]==[r['variantId'] for r in base]
    print('PASS cleared preferences restore original ordering')
finally:
    client.close()
