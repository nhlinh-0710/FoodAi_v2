package com.foodai.backend.admin;

import java.math.BigDecimal;
import java.util.Map;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import tools.jackson.databind.ObjectMapper;

class CatalogReviewTest {
    private final ObjectMapper json = new ObjectMapper();
    private final CatalogReviewService.Target target = new CatalogReviewService.Target(
        "prices", 1, "price", "Giá", Map.of("lower",new BigDecimal("20000.00"),"upper",35000), "v");
    private final Map<String,Object> old = Map.of("nutritionStatus","AVAILABLE","nutritionSource","A",
            "caloriesKcal",200,"proteinG",12,"carbsG",20,"fatG",4);

    @Test void comparesVndAcrossNumberTypes() {
        var same = CatalogReviewService.validate(target,json.readTree("{\"lower\":20000,\"upper\":35000}"));
        assertTrue(CatalogReviewService.unchanged(target,same));
        same.put("upper",35001L);
        assertFalse(CatalogReviewService.unchanged(target,same));
    }

    @Test void requiresOrderedIntegerPricesWithSameFields() {
        for (String text : new String[]{"{\"lower\":35001,\"upper\":35000}", "{\"lower\":0,\"upper\":35000}",
                "{\"lower\":20000.5,\"upper\":35000}", "{\"lower\":20000,\"reference\":30000,\"upper\":35000}"})
            assertEquals(400,assertThrows(AdminFailure.class,()->CatalogReviewService.validate(target,json.readTree(text))).status());
    }

    @Test void blocksSourceOnlyEditsAndUnchangedImports() {
        for (String text : new String[]{"{\"nutritionSource\":\"B\"}", "{\"nutritionSource\":null}",
                "{\"nutritionSource\":\"B\",\"caloriesKcal\":201}",
                "{\"nutritionSource\":\"B\",\"caloriesKcal\":200.0,\"proteinG\":12,\"carbsG\":20,\"fatG\":4}",
                "{\"nutritionSource\":\"B\",\"caloriesKcal\":201,\"proteinG\":12,\"carbsG\":20,\"fatG\":4,\"dataQuality\":\"VERIFIED\"}"}) {
            var failure = assertThrows(AdminFailure.class,()->AdminMutationService.checkSourceUpdate(json.readTree(text),old));
            assertEquals("SOURCE_REVIEW_REQUIRED",failure.code());
        }
    }

    @Test void permitsCompleteNewAnalysisAndExistingCitation() {
        AdminMutationService.checkSourceUpdate(json.readTree("{\"nutritionSource\":\"A\",\"caloriesKcal\":201}"),old);
        AdminMutationService.checkSourceUpdate(json.readTree(
                "{\"nutritionSource\":\"B\",\"caloriesKcal\":201,\"proteinG\":12,\"carbsG\":20,\"fatG\":4}"),old);
    }
}
