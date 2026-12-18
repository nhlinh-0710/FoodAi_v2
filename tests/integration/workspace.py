"""Real database regression for AT-11, AT-22, AT-25–27. Use a disposable v2 stack."""
from datetime import date, timedelta
import os
import uuid
from live import call, login, create, concurrent, key, report

if not __debug__ or os.environ.get("FOODAI_QA") != "private-v2-test":
    raise SystemExit("Disposable QA only.")

def match(revision):
    return {"If-Match": f'"{revision}"'}

def race(client, path, payloads, revision, method="PATCH"):
    statuses = concurrent(lambda i: client.request(method, path, json=payloads[i], headers=match(revision)).status_code)
    assert sorted(statuses) == [200, 409], (path, statuses)
    return statuses.index(200)

def same_day(user, day, expected, count, state):
    canonical = call(user, "diary/daily-summary?date="+day)
    assert canonical["effectiveDate"] == day and canonical["recordedItemCount"] == count
    assert canonical["diaryCompleteness"] == state and canonical["consumedCaloriesKcal"] == expected, (state, canonical)
    views = {
        "history": call(user, "diary/daily?date="+day)["dailyNutrition"],
        "range": call(user, f"diary/history?from={day}&to={day}")["dailyNutrition"],
        "eat-out": call(user, "recommendations/eat-out", dict(date=day, limit=3))["context"],
        "next": call(user, "recommendations/next-meal", dict(date=day, limit=3))["context"],
        "kitchen": call(user, "recommendations/cook-home/catalog?date="+day)["dailyNutrition"],
        "dish": call(user, "recommendations/cook-home/dish", dict(date=day, people=2, recipeId=1, allowUnverifiedCost=True))["dailyNutrition"]
    }
    fields = ("effectiveDate", "todayDate", "isToday", "timezone", "goalConfigured", "goalType", "profileConfigured",
              "diaryCompleteness", "calorieBudgetState", "recordedItemCount", "unknownNutritionItemCount",
              "consumedCaloriesKcal", "targetDailyCaloriesKcal", "remainingCaloriesKcal", "exceededCaloriesKcal",
              "targetMacrosG", "consumedMacrosG", "remainingMacrosG")
    for name, view in views.items():
        for field in fields:
            assert view.get(field)==canonical[field], (name, day, field, view.get(field), canonical[field])
    if state == "COMPLETE":
        chat=call(user,"chat/food-assistant",dict(message="Tổng calo đã ăn?",contextDate=day))
        assert chat["source"]=="FOODAI_LOCAL_DATA" and str(expected) in chat["reply"], chat["reply"][:260]
    report("AT11", day, state, count, expected, "6 views x", len(fields), "fields", "and local assistant" if state=="COMPLETE" else "")

def user_checks(u):
    me=call(u,"me")
    rev=me["revision"]
    assert u.patch("me/profile",json={"ageYears":28}).status_code==428
    assert u.patch("me/workspace",headers=match(rev),json={"settings":{"timezoneName":"Asia/Tokyo"},"profile":{"heightCm":-1}}).status_code==400
    after=call(u,"me")
    assert after["revision"]==rev and after["settings"]==me["settings"]
    profile=dict(ageYears=28,heightCm=165,weightKg=60,biologicalSex="FEMALE",activityLevel="LIGHT")
    both=[dict(profile=dict(profile,weightKg=kg),settings={"timezoneName":"Asia/Ho_Chi_Minh"}) for kg in (60,62)]
    winner=race(u,"me/workspace",both,rev)
    me=call(u,"me")
    assert me["revision"]==rev+1 and me["profile"]["currentWeightKg"]==both[winner]["profile"]["weightKg"]
    race(u,"me/goals",[dict(goalType=t,eligibilityConfirmed=True) for t in ("GAIN","MAINTAIN")],me["revision"],"PUT")
    report("AT26 profile and goal races [200,409], missing precondition 428 and atomic rollback")
    today=call(u,"diary/daily-summary")["todayDate"]
    prev=str(date.fromisoformat(today)-timedelta(days=1))
    def payload(day, known=True):
        item = dict(foodId=1,variantId=1,consumedGrams=100) if known else dict(foodId=2,variantId=17,consumedGrams=100)
        return dict(mealType="LUNCH",eatenAt=day+"T04:45:00Z",items=[item])
    url="diary/meals"
    h=key()
    rec=concurrent(lambda i:call(u,url,payload(today),headers=h))
    assert rec[0]["id"]==rec[1]["id"]
    call(u,url,payload(prev),headers=h,allow=(409,))
    record=rec[0]
    meal=url+"/"+str(record["id"])
    item=meal+"/items/"+str(record["items"][0]["id"])
    same_day(u,today,276,1,"COMPLETE")
    assert u.put(item,json={"consumedGrams":200}).status_code==428
    assert u.put(item,json={"consumedGrams":-1},headers=match(0)).status_code==400
    assert call(u,meal)["revision"]==0
    choices=[{"consumedGrams":150},{"consumedGrams":200}]
    i=race(u,item,choices,0,"PUT")
    current=call(u,meal)
    assert current["revision"]==1 and current["items"][0]["consumedGrams"]==choices[i]["consumedGrams"]
    assert u.delete(meal,headers=match(0)).status_code==409
    same_day(u,today,[414,552][i],1,"COMPLETE")
    call(u,url,payload(prev),headers=key())
    same_day(u,prev,276,1,"COMPLETE")
    unknown=call(u,url,payload(today,False),headers=key())
    same_day(u,today,[414,552][i],2,"PARTIAL")
    call(u,meal,method="DELETE",headers=match(1))
    call(u,url,payload(today),headers=h,allow=(409,))
    same_day(u,today,None,1,"UNKNOWN")
    call(u,url+"/"+str(unknown["id"]),method="DELETE",headers=match(0))
    same_day(u,today,0,0,"EMPTY")
    report("AT25 AT26 AT27 meal duplicate suppression, rollback, edit [200,409], stale delete 409 and no resurrection")

def catalog_checks(a,u):
    name="QA-"+uuid.uuid4().hex[:10]
    def add(resource,body):
        k=key()
        before=call(a,"admin/"+resource,body,headers=k)
        again=call(a,"admin/"+resource,body,headers=k)
        assert before["id"]==again["id"] and before["workspaceCreated"] is True
        return "admin/"+resource+"/"+str(before["id"]),before
    def patch(path,record,**fields):
        return call(a,path,fields,"PATCH",headers=key(record["version"]))
    def delete(path,record,code=200):
        return call(a,path,method="DELETE",headers=key(record["version"]),allow=(code,))
    def seen():
        return any(r["nameVi"]==name for r in call(u,"discovery/feed",params={"q":name})["items"])
    for r in ("foods","variants","portions"):
        path="admin/"+r+"/1"
        delete(path,call(a,path),409)
    report("AT22 protected seed foods, variants and portions")
    fpath,f=add("foods",dict(nameVi=name,nutritionStatus="PENDING",catalogStatus="DRAFT"))
    assert not seen()
    vpath,v=add("variants",dict(foodId=f["id"],variantKey="qa_test",nameVi=name+" test",nutritionStatus="PENDING",active=False))
    bad=dict(foodId=1,variantId=v["id"],portionKey="MEDIUM",labelVi="Thử",servingUnit="phần",grams=110,weightBasis="ESTIMATED_SERVING",active=False)
    call(a,"admin/portions",bad,headers=key(),allow=(409,))
    ppath,p=add("portions",dict(bad,foodId=f["id"]))
    v=patch(vpath,v,nameVi=name+" sample",active=True)
    call(a,ppath,dict(grams=120,active=True),"PATCH",headers=key(p["version"]),allow=(409,))
    p=patch(ppath,call(a,ppath),grams=120,active=True)
    f=patch(fpath,call(a,fpath),catalogStatus="PUBLISHED")
    assert seen()
    selected=call(u,"foods/"+str(f["id"])+"/variants")
    assert any(w["id"]==v["id"] and any(x["grams"]==120 for x in w["portions"]) for w in selected["variants"])
    delete(fpath,f,409)
    f=patch(fpath,f,catalogStatus="ARCHIVED")
    assert not seen()
    delete(fpath,f,409)
    p=patch(ppath,p,active=False)
    v=patch(vpath,v,active=False)
    delete(vpath,v,409)
    delete(ppath,p)
    delete(vpath,call(a,vpath))
    delete(fpath,call(a,fpath))
    for path in (fpath,vpath,ppath):
        call(a,path,allow=(404,))
    history=call(a,"admin/governance/history")
    assert any(x["resourceType"]=="foods" and x["resourceId"]==f["id"] for x in history)
    report("AT22 AT23 AT25 create replay, draft/publish/archive, links, discover refresh, delete protections and retained history")

if __name__=="__main__":
    with_user=create()
    admin=login({"email":os.environ["QA_ADMIN"],"password":os.environ["QA_ADMIN_PASSWORD"]})
    try:
        user_checks(with_user)
        catalog_checks(admin,with_user)
    finally:
        with_user.close()
        admin.close()
