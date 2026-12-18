package com.foodai.backend.common;

import static org.junit.jupiter.api.Assertions.*;
import org.junit.jupiter.api.Test;
import com.foodai.backend.exception.FoodApiException;

class RevisionTest {
    @Test void requiresOneStrongRevision() {
        assertEquals(0, Revision.require("\"0\""));
        assertEquals(42, Revision.require("\"42\""));
        assertEquals(428, assertThrows(FoodApiException.class, () -> Revision.require(null)).getStatus().value());
        for (String value : new String[]{"*", "1", "\"-1\"", "\"01\"", "\"9223372036854775808\"", "W/\"3\"", "\"1\",\"2\""})
            assertEquals(400, assertThrows(FoodApiException.class, () -> Revision.require(value)).getStatus().value());
    }
}
