"""G16. Requires the disposable local v2 acceptance environment and a seeded catalog."""
import os
import secrets
from contextlib import contextmanager

if not __debug__ or os.environ.get("FOODAI_QA") != "private-v2-test":
    raise SystemExit("This test writes review records and needs a private disposable QA database.")
from live import call, login, create, key, new, concurrent, report

root = "admin/governance/"
a = login(dict(email=os.environ["QA_ADMIN"], password=os.environ["QA_ADMIN_PASSWORD"]))

@contextmanager
def second_admin():
    credentials = dict(email="review-"+secrets.token_hex(8)+"@example.test", password="Test1"+secrets.token_hex(12))
    identity = call(new(), "auth/register", dict(fullName="QA Reviewer", **credentials))
    path = "admin/users/"+str(identity["id"])
    def role(value):
        call(a, path, dict(role=value), "PATCH", headers=key(call(a,path)["version"]))
    role("ADMIN")
    try:
        yield login(credentials)
    finally:
        role("USER")

def target(path):
    return call(a, root+"targets/"+path)

def pending(rid):
    return next(row for row in call(a,root+"reviews")["items"] if row["id"]==rid)

def submit(path, changes):
    url = root+"targets/"+path+"/reviews"
    body = dict(changes=changes, reason="Đối chiếu dữ liệu trên máy QA")
    h = key(target(path)["version"])
    first = call(a,url,body,headers=h)
    assert first == call(a,url,body,headers=h)
    call(a,url,dict(body,reason="Nội dung khác"),headers=h,allow=(409,))
    return pending(first["id"])

def decide(actor, row, state, status=200):
    path = root+"reviews/"+str(row["id"])+"/decision"
    body = dict(state=state, note="Đã kiểm tra trên máy QA")
    h = key(row["version"])
    result = call(actor,path,body,headers=h,allow=(status,))
    if status==200:
        assert result["state"]==state and result==call(actor,path,body,headers=h)
        call(actor,path,body,headers=key(row["version"]),allow=(409,))
    return result

def run(b,u):
    call(u,root+"reviews",allow=(403,))
    call(u,root+"targets/recipes/1/reviews",{},headers=key(),allow=(403,))
    t=target("recipes/1")
    body=dict(changes=dict(t["values"],title="QA test"),reason="Đối chiếu dữ liệu")
    url=root+"targets/recipes/1/reviews"
    call(a,url,body,headers=key(),allow=(428,))
    call(a,url,dict(body,changes=dict(body["changes"],servings=9)),headers=key(t["version"]),allow=(400,))
    call(a,url,dict(body,changes=dict(body["changes"],steps=[])),headers=key(t["version"]),allow=(400,))
    call(a,url,body,headers=key("0"*64),allow=(409,))
    call(a,root+"targets/prices/1/reviews",dict(changes=dict(lower=50,reference=70,upper=5),reason="QA"),
         headers=key(target("prices/1")["version"]),allow=(400,))
    report("reviews: RBAC, If-Match, shape, empty steps, price bounds, stale target")
    statuses={x["providerType"]:x["status"] for x in call(a,"admin/locations")["items"]}
    assert statuses["MAP_TILES"]==statuses["OPEN_DATA_API"]=="NOT_PROBED"
    assert statuses["EXTERNAL_LINK"]=="LINK_ONLY"
    assert statuses["EXTERNAL_API"] in ("NOT_CONFIGURED","NOT_PROBED")
    report("unprobed external providers do not claim availability")
    before=t["values"]
    edited=dict(title=before["title"]+" QA",steps=before["steps"]+["Đối chiếu trên máy QA."])
    row=submit("recipes/1",edited)
    decide(a,row,"APPROVED",403)
    decide(b,row,"WITHDRAWN",403)
    decide(a,row,"WITHDRAWN")
    assert target("recipes/1")["values"]==before
    stale=submit("recipes/1",dict(edited,title=edited["title"]+" 2"))
    race=submit("recipes/1",edited)
    assert target("recipes/1")["values"]==before
    def dish():
        return call(u,"recommendations/cook-home/dish",dict(recipeId=1,people=2,allowUnverifiedCost=True))
    try:
        replies=concurrent(lambda i:b.post(root+"reviews/"+str(race["id"])+"/decision",
                json=dict(state="APPROVED",note="Đã kiểm tra"),headers=key(race["version"])).status_code)
        assert sorted(replies)==[200,409],replies
        assert target("recipes/1")["values"]==edited
        assert dish()["nameVi"]==edited["title"] and dish()["steps"][-1]["instruction"]==edited["steps"][-1]
        assert edited["title"] in [d["title"] for d in call(u,"recommendations/cook-home/catalog")["recipes"]]
        assert edited["title"] in str(call(u,"discovery/feed",params=dict(size=50)))
        decide(b,stale,"APPROVED",409)
        decide(b,stale,"REJECTED")
    finally:
        if target("recipes/1")["values"]!=before:
            decide(b,submit("recipes/1",before),"APPROVED")
    assert dish()["nameVi"]==before["title"]
    report("reviews: no self-approval, withdrawal, replay, concurrent decisions [200,409], stale rejection, Cook Home + Discovery")
    prices=call(a,"admin/prices?size=100")["items"]
    for item in ["data03-hmong-mustard-greens","banh_bao"]:
        path="prices/"+str(next(r["id"] for r in prices if r["itemKey"]==item))
        price_target=target(path)
        original=price_target["values"]
        if item.startswith("data03-"):
            assert item not in price_target["name"]
        call(a,root+"targets/"+path+"/reviews",dict(changes=original,reason="QA no change"),
             headers=key(price_target["version"]),allow=(400,))
        changed={k:v+1000 for k,v in original.items()}
        def read():
            if item=="banh_bao":
                return next(row["referencePriceVnd"]["max"] for row in call(u,"recommendations/eat-out",dict(limit=12,mealType="LUNCH",excludedFoodIds=list(range(2,21))))["recommendations"] if row["foodId"]==1)
            return next(x["estimatedCostVnd"]["upper"] for x in dish()["ingredients"] if x["ingredientKey"]==item)
        value=read()
        row=submit(path,changed)
        assert read()==value
        try:
            decide(b,row,"APPROVED")
            assert target(path)["values"]==changed and read()>value
        finally:
            if target(path)["values"]!=original:
                decide(b,submit(path,original),"APPROVED")
        assert read()==value
        report("price approved and reverted with live user projection",item)
    food=call(a,"admin/foods",dict(nameVi="QA-"+secrets.token_hex(5),catalogStatus="DRAFT",nutritionStatus="PENDING"),headers=key())
    variant=None
    try:
        variant=call(a,"admin/variants",dict(foodId=food["id"],variantKey="test",nameVi="QA nguồn",active=False,nutritionStatus="PENDING"),headers=key())
        path="sources/"+str(variant["id"])
        values=dict(nutritionSource="Tài liệu đối chiếu QA 2026")
        direct="admin/variants/"+str(variant["id"])
        call(a,direct,values,"PATCH",headers=key(call(a,direct)["version"]),allow=(409,))
        draft=submit(path,dict(nutritionSource="Đề xuất ban đầu"))
        call(a,direct,dict(nameVi="QA nguồn cập nhật"),"PATCH",headers=key(call(a,direct)["version"]))
        decide(b,draft,"APPROVED",409)
        decide(a,draft,"WITHDRAWN")
        decide(b,submit(path,values),"APPROVED")
        assert target(path)["values"]==values
        assert call(a,"admin/variants/"+str(variant["id"]))["verificationStatus"]=="UNVERIFIED"
        report("source-only direct PATCH and stale approval blocked, reviewed source remains unverified")
    finally:
        for kind,record in (("variants",variant),("foods",food)):
            if record:
                path="admin/"+kind+"/"+str(record["id"])
                call(a,path,method="DELETE",headers=key(call(a,path)["version"]))
    actions={r["action"] for r in call(a,"admin/audit-logs?size=100")["items"]}
    assert {"CATALOG_REVIEW_SUBMIT","CATALOG_REVIEW_APPROVED","CATALOG_REVIEW_REJECTED","CATALOG_REVIEW_WITHDRAWN"}<=actions
    report("audit trail for all four actions")
if __name__=="__main__":
    with second_admin() as reviewer:
        run(reviewer,create())
