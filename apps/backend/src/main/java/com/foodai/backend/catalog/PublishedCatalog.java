package com.foodai.backend.catalog;

import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/** Read approved changes in one query per catalog, never once per dish. */
@Service
public class PublishedCatalog {
    public record Entry(long revision, JsonNode values) {}
    private final JdbcTemplate jdbc;
    private final ObjectMapper mapper;

    public PublishedCatalog(JdbcTemplate jdbc, ObjectMapper mapper) {
        this.jdbc = jdbc;
        this.mapper = mapper;
    }

    public Map<String, Entry> latest(String kind) {
        Map<String, Entry> published = new LinkedHashMap<>();
        jdbc.query("""
            SELECT r.item_key,r.id,CAST(r.proposed_json AS CHAR) AS payload
            FROM catalog_reviews r JOIN (
                SELECT MAX(id) AS id FROM catalog_reviews
                WHERE kind=? AND state='APPROVED' GROUP BY item_key
            ) current_values ON current_values.id=r.id
            """, rs -> {
            published.put(rs.getString(1), new Entry(rs.getLong(2), mapper.readTree(rs.getString(3))));
        }, kind);
        return published;
    }
}
