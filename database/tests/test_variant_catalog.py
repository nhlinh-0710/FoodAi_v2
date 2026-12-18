"""Invariant tests for the HITL variant/nutrition catalog generator (pure Python, no DB, no network).

Run: python -B -m unittest database/tests/test_variant_catalog.py   (from application)
"""
import json
import sys
import unittest
from decimal import Decimal
from pathlib import Path

VARIANTS = Path(__file__).resolve().parents[1] / "catalog" / "variants"
sys.path.insert(0, str(VARIANTS))
import build_variant_catalog as b  # noqa: E402

COMPUTED, ERRORS = b.build()
COMPONENTS = json.loads((VARIANTS / "nutrition-components.v1.json").read_text(encoding="utf-8"))["components"]
ALL = [(label, v) for label, f in COMPUTED["foods"].items() for v in f["variants"]]


class CatalogInvariants(unittest.TestCase):
    def test_build_has_no_errors(self):
        self.assertEqual(ERRORS, [])

    def test_twenty_foods_each_with_other_and_at_least_one_nutrition_variant(self):
        self.assertEqual(len(COMPUTED["foods"]), 20)
        for label, food in COMPUTED["foods"].items():
            others = [v for v in food["variants"] if v["isOther"]]
            self.assertEqual(len(others), 1, label)
            self.assertEqual(others[0]["nutritionStatus"], "PENDING", label)
            self.assertIsNone(others[0]["per100"], label)
            self.assertTrue(any(v["nutritionStatus"] == "AVAILABLE" for v in food["variants"]), label)

    def test_pending_is_null_never_zero_and_available_is_positive(self):
        for label, v in ALL:
            if v["nutritionStatus"] == "PENDING":
                self.assertIsNone(v["per100"], f"{label}.{v['key']}")
                self.assertIsNone(v["dataQuality"])
            else:
                self.assertGreater(Decimal(v["per100"]["kcal"]), 0, f"{label}.{v['key']}")
                self.assertIn(v["dataQuality"], ("VERIFIED", "ESTIMATED"))
                self.assertTrue(v["source"])

    def test_verified_only_for_same_dish_direct_entries(self):
        for label, v in ALL:
            if v["dataQuality"] == "VERIFIED":
                self.assertEqual(v["method"], "DIRECT_REFERENCE")
                self.assertEqual(v["basis"]["equivalence"], "SAME_DISH")
                self.assertEqual(v["verification"], "PRIMARY_SOURCE_VERIFIED")
            if v["method"] == "RECIPE_CALCULATION":
                self.assertEqual(v["dataQuality"], "ESTIMATED")

    def test_recipe_per100_recomputes_from_components_and_final_weight(self):
        for label, v in ALL:
            if v["method"] != "RECIPE_CALCULATION":
                continue
            basis = v["basis"]
            final = Decimal(str(basis["finalEdibleGrams"]))
            kcal = sum(Decimal(str(i["per100g"]["kcal"])) * Decimal(str(i["grams"])) / 100 for i in basis["items"])
            self.assertEqual(b.r2(kcal / final * 100), Decimal(v["per100"]["kcal"]), f"{label}.{v['key']}")
            self.assertEqual(v["portions"]["MEDIUM"], str(b.r2(final)))

    def test_components_are_primary_and_atwater_consistent(self):
        for key, c in COMPONENTS.items():
            self.assertEqual(c["verificationStatus"], "PRIMARY_SOURCE_VERIFIED", key)
            self.assertTrue(c["source"]["id"], key)
            est = 4 * c["protein"] + 4 * c["carbs"] + 9 * c["fat"]
            self.assertLessEqual(abs(est - c["kcal"]), max(15, 0.2 * c["kcal"]), key)

    def test_identical_values_only_for_documented_equivalent_variants(self):
        seen = {}
        allowed = {frozenset({"banh_mi.trung", "banh_mi.op_la"})}
        for label, v in ALL:
            if v["per100"]:
                seen.setdefault(tuple(sorted(v["per100"].items())), []).append(f"{label}.{v['key']}")
        for keys in seen.values():
            if len(keys) > 1:
                self.assertIn(frozenset(keys), allowed, keys)

    def test_v1_secondary_values_were_replaced_by_nin(self):
        self.assertEqual(COMPONENTS["GIO_LUA"]["source"]["id"], "7069")
        self.assertEqual(COMPONENTS["GIO_LUA"]["kcal"], 205.0)
        self.assertEqual(COMPONENTS["BREAD_VN"]["kcal"], 250.0)

    # V2 uses Flyway, not the four historical migration drafts and manual approval checklist.
    migration = VARIANTS.parents[1] / "migrations"
    schema = (migration / "V1__schema.sql").read_text().lower().replace("`","")
    seed = (migration / "V2__catalog.sql").read_text()
    workspace = (migration / "V3__workspace.sql").read_text()

    def test_generated_sql_guards_target_database(self):
        for sql in (self.schema,self.seed.lower()):
            self.assertIn("database() = 'foodai_v2'",sql)
            self.assertIn("not in ('foodai', 'foodai_staging')",sql)
            self.assertNotIn("use foodai",sql)
        self.assertNotIn("ALTER TABLE",self.seed)
        self.assertIn("START TRANSACTION;",self.seed)
        self.assertIn("zero_personal_data ok",self.seed)
        self.assertNotRegex(self.seed.lower(),r"insert into .?(users|diary_items|diary_meals|audit_logs)\b")

    def test_fix1_check_constraint_explicit_not_null_and_nonblank_source(self):
        constraint = next(i for i in self.schema.splitlines() if "chk_food_variants_nutrition" in i)
        for col in ("calories_per_100g_kcal","protein_per_100g_g","carbs_per_100g_g","fat_per_100g_g"):
            for expr in (" is null"," is not null"," >= 0"):
                self.assertIn(col+expr,constraint)
        self.assertIn("nutrition_source is not null",constraint)
        self.assertIn("char_length(trim(nutrition_source)) > 0",constraint)
        self.assertIn("chk_food_variants_other_pending",self.schema)

    def test_fix2_seed_pre_commit_assertions(self):
        seed = self.seed
        commit_pos = seed.index("\nCOMMIT;")
        before_commit = seed[:commit_pos]
        for guard in (
            "variants_count_guard", "available_count_guard", "estimated_count_guard",
            "verified_count_guard", "pending_count_guard", "other_count_guard",
            "portions_count_guard", "all_20_base_foods_covered_guard",
            "available_variant_three_portions_guard", "no_available_null_nutrition_guard",
            "no_pending_nonnull_nutrition_guard", "portion_variant_food_integrity_guard",
            "variant_food_integrity_guard",
        ):
            self.assertIn(guard, before_commit, f"missing pre-COMMIT assertion {guard}")

    def test_fix3_exact_20_model_mapping_guards(self):
        import ast,re
        loader=VARIANTS.parents[2] / "apps/ai-service/app/model_loader.py"
        mapping=next(ast.literal_eval(n.value) for n in ast.parse(loader.read_text()).body if isinstance(n,ast.AnnAssign) and n.target.id=="EXPECTED_CLASS_MAP")
        seeded=re.findall(r"'foodai-yolov8-v1','([a-z_]+)',([0-9]+)\)",self.seed)
        self.assertEqual(len(seeded),20)
        self.assertEqual({int(i)-1:k for k,i in seeded},mapping)
        self.assertEqual(set(mapping.values()),set(b.EXPECTED_LABELS))
        for guard in ("model_mapping_total_20_guard","model_mapping_exact_labels_guard",
                      "model_mapping_unique_labels_guard","model_mapping_distinct_foods_guard"):
            self.assertIn(guard,self.seed)

    def test_no_destructive_downgrade_or_diary_drop(self):
        for sql in [self.schema,self.seed.lower(),self.workspace.lower()]:
            self.assertNotIn("drop table",sql)
            self.assertNotIn("truncate table",sql)
            self.assertNotIn("delete from diary",sql)
        config=VARIANTS.parents[2] / "apps/backend/src/main/resources/application.properties"
        self.assertIn("spring.flyway.clean-disabled=true",config.read_text())

    def test_restore_requires_confirmation_and_safety_backup(self):
        for ext in ["ps1","sh"]:
            scripts=VARIANTS.parents[2]/"scripts"
            text=(scripts/("restore-db."+ext)).read_text()
            self.assertLess(text.index("RESTORE foodai_v2"),text.index("backup-db"))
            self.assertLess(text.index("backup-db"),text.index("--binary-mode"))
            self.assertIn("--default-character-set=utf8mb4",text)
            self.assertNotIn("down -v",text)

    def test_meal_receipt_and_snapshot_protection(self):
        self.assertIn("PRIMARY KEY(user_id,request_id)",self.workspace)
        self.assertIn("REFERENCES diary_meals(id) ON DELETE SET NULL",self.workspace)
        self.assertIn("nutrition_snapshot json",self.schema)

    def test_fix7_estimated_recipes_with_primary_ingredients_stay_estimated(self):
        primary_estimated = [
            f"{l}.{v['key']}" for l, v in ALL
            if v["verification"] == "PRIMARY_SOURCE_VERIFIED" and v["dataQuality"] == "ESTIMATED"
        ]
        self.assertEqual(len(primary_estimated), 137)
        fe=(VARIANTS.parents[2]/"apps/web/src/api.ts").read_text()
        self.assertIn('v === "ESTIMATED"',fe)
        self.assertIn('"Ước tính"',fe)
        self.assertIn('"Chưa có dữ liệu"',fe)


if __name__ == "__main__":
    unittest.main()
