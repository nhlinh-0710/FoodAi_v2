package com.foodai.backend.admin;

import com.foodai.backend.admin.AdminResourcePolicy.Resource;
import com.foodai.backend.auth.CurrentUser;
import com.foodai.backend.catalog.PublishedCatalog;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@Service
public class CatalogReviewService {
    private final JdbcTemplate jdbc;
    private final ObjectMapper mapper;
    private final AdminReadService reads;
    private final AdminMutationService mutations;
    private final AdminCatalogService catalog;
    private final PublishedCatalog published;
    private final AdminAuditService audit;

    public CatalogReviewService(JdbcTemplate jdbc, ObjectMapper mapper, AdminReadService reads,
            AdminMutationService mutations, AdminCatalogService catalog, PublishedCatalog published, AdminAuditService audit) {
        this.jdbc=jdbc;
        this.mapper=mapper;
        this.reads=reads;
        this.mutations=mutations;
        this.catalog=catalog;
        this.published=published;
        this.audit=audit;
    }

    public record Target(String kind, long id, String key, String name, Map<String,Object> values, String version) {}
    public record Receipt(long id, String state) {}

    @Transactional(readOnly=true, isolation=Isolation.REPEATABLE_READ)
    public Target target(String kind, long id) {
        if (id < 1) throw invalid();
        Resource resource = switch(kind) {
            case "recipes" -> Resource.recipes;
            case "prices" -> Resource.prices;
            case "sources" -> Resource.variants;
            default -> throw invalid();
        };
        var row = reads.detail(resource,id);
        Map<String,Object> fields = new LinkedHashMap<>();
        String key;
        String name;
        if (resource == Resource.variants) {
            fields.put("nutritionSource", row.get("nutritionSource"));
            return new Target(kind,id,"variant:"+id,(String)row.get("nameVi"),fields,(String)row.get("version"));
        }
        if (!"RUNTIME_JSON_CATALOG".equals(row.get("dataOrigin"))) throw invalid();
        if (resource == Resource.recipes) {
            key = (String)row.get("key");
            name = (String)row.get("title");
            fields.put("title", name);
            fields.put("steps", ((List<?>)row.get("steps")).stream().map(s -> ((Map<?,?>)s).get("instruction")).toList());
        } else {
            key = row.get("priceType")+":"+row.get("itemKey");
            name = row.get("nameVi")+" · "+row.get("basisQuantity")+" "+row.get("unit")+" · "+row.get("region");
            fields.put("lower",row.get("lower"));
            if (row.containsKey("reference")) fields.put("reference",row.get("reference"));
            fields.put("upper",row.get("upper"));
        }
        var latest = published.latest(kind).get(key);
        return new Target(kind,id,key,name,fields,reads.hash(List.of(kind,key,row,latest==null ? 0 : latest.revision())));
    }

    @Transactional(readOnly=true, isolation=Isolation.REPEATABLE_READ)
    public Object list(String state,int page,long userId) {
        if (!Set.of("PENDING","APPROVED","REJECTED","WITHDRAWN","ALL").contains(state) || page<0) throw invalid();
        String filter = "ALL".equals(state) ? "" : " WHERE state=?";
        List<Object> args=new ArrayList<>();
        if (!filter.isEmpty()) args.add(state);
        long total=jdbc.queryForObject("SELECT COUNT(*) FROM catalog_reviews"+filter,Long.class,args.toArray());
        args.add(page*10L);
        var items=jdbc.queryForList("""
                SELECT id, kind, target_id AS targetId, item_name AS name, state, author_id AS authorId,
                reviewer_id AS reviewerId, reason, decision_note AS decisionNote, created_at AS createdAt,
                decided_at AS decidedAt, CAST(before_json AS CHAR) AS oldValues, CAST(proposed_json AS CHAR) AS changes
                FROM catalog_reviews
                """+filter+" ORDER BY id DESC LIMIT 10 OFFSET ?",args.toArray());
        for (var row:items) {
            row.put("mine",((Number)row.get("authorId")).longValue()==userId);
            for (String field:List.of("oldValues","changes")) row.put(field,reads.readMap(row.get(field).toString()));
            row.put("version",reviewVersion(((Number)row.get("id")).longValue(),(String)row.get("state")));
        }
        return Map.of("items",items,"total",total);
    }

    @Transactional(isolation=Isolation.READ_COMMITTED)
    public Receipt propose(CurrentUser actor,String kind,long id,String match,String key,JsonNode body) {
        String uuid=authorize(actor,key);
        shape(body,Set.of("changes","reason"));
        String reason=required(body.get("reason"),500);
        String hash=reads.hash(List.of(kind,id,precondition(match),reads.toMap(body)));
        var previous=jdbc.queryForList("SELECT id,request_hash FROM catalog_reviews WHERE author_id=? AND request_key=?",
                actor.userId(),uuid);
        if (!previous.isEmpty()) {
            var row=previous.getFirst();
            if (!hash.equals(row.get("request_hash"))) throw conflict();
            return new Receipt(((Number)row.get("id")).longValue(),"PENDING");
        }
        var base=target(kind,id);
        if (!base.version().equals(precondition(match))) throw conflict();
        var changes=validate(base,body.get("changes"));
        if (unchanged(base,changes))
            throw new AdminFailure(400,"NO_CHANGE","Cần thay đổi ít nhất một giá trị.");
        var holder=new GeneratedKeyHolder();
        jdbc.update(connection->{
            var statement=connection.prepareStatement("""
                INSERT INTO catalog_reviews(kind,target_id,item_key,item_name,base_version,before_json,proposed_json,
                    reason,author_id,request_key,request_hash) VALUES(?,?,?,?,?,?,?,?,?,?,?)
                """,java.sql.Statement.RETURN_GENERATED_KEYS);
            Object[] args={kind,id,base.key(),base.name(),base.version(),reads.writeJson(base.values()),
                          reads.writeJson(changes),reason,actor.userId(),uuid,hash};
            for(int i=0;i<args.length;i++) statement.setObject(i+1,args[i]);
            return statement;
        },holder);
        long reviewId=Objects.requireNonNull(holder.getKey()).longValue();
        audit.success(actor,"CATALOG_REVIEW_SUBMIT","catalog-reviews",reviewId);
        return new Receipt(reviewId,"PENDING");
    }

    @Transactional(isolation=Isolation.READ_COMMITTED)
    public Receipt decide(CurrentUser actor,long id,String match,String key,JsonNode body) {
        String uuid=authorize(actor,key);
        shape(body,Set.of("state","note"));
        String note=required(body.get("note"),500);
        String state=required(body.get("state"),12);
        if (!Set.of("APPROVED","REJECTED","WITHDRAWN").contains(state)) throw invalid();
        String hash=reads.hash(List.of(id,precondition(match),state,note));
        var rows=jdbc.queryForList("""
            SELECT id,kind,target_id,item_key,base_version,state,author_id,reviewer_id,decision_key,decision_hash,
                   CAST(proposed_json AS CHAR) AS changes
            FROM catalog_reviews WHERE id=? FOR UPDATE
            """,id);
        if (rows.isEmpty()) throw new AdminFailure(404,"REVIEW_NOT_FOUND");
        var row=rows.getFirst();
        if (!"PENDING".equals(row.get("state"))) {
            if (actor.userId().equals(row.get("reviewer_id")) && uuid.equals(row.get("decision_key"))
                    && hash.equals(row.get("decision_hash"))) return new Receipt(id,state);
            throw conflict();
        }
        boolean author=actor.userId().equals(row.get("author_id"));
        if (author != "WITHDRAWN".equals(state)) throw new AdminFailure(403,"INDEPENDENT_REVIEW_REQUIRED");
        if (!reviewVersion(id,"PENDING").equals(precondition(match))) throw conflict();
        if (state.equals("APPROVED")) {
            long targetId=((Number)row.get("target_id")).longValue();
            String kind=(String)row.get("kind");
            var current=target(kind,targetId);
            if (!row.get("base_version").equals(current.version()) || !row.get("item_key").equals(current.key()))
                throw conflict();
            JsonNode changes=mapper.readTree((String)row.get("changes"));
            validate(current,changes);
            if (kind.equals("sources")) {
                catalog.patch(Resource.variants,targetId,changes,reads.detail(Resource.variants,targetId),
                        actor.userId(),Instant.now());
            }
        }
        jdbc.update("""
            UPDATE catalog_reviews SET state=?,reviewer_id=?,decision_key=?,decision_hash=?,decision_note=?,
                decided_at=CURRENT_TIMESTAMP(3) WHERE id=?
            """,state,actor.userId(),uuid,hash,note,id);
        audit.success(actor,"CATALOG_REVIEW_"+state,"catalog-reviews",id);
        return new Receipt(id,state);
    }

    // Use the same lock order as AdminMutationService, including when a reviewer is suspended.
    private String authorize(CurrentUser actor,String key) {
        AdminAuthorization.require(actor);
        mutations.requireSchema();
        var active=jdbc.queryForList("SELECT id FROM users WHERE role='ADMIN' AND account_status='ACTIVE' ORDER BY id FOR UPDATE",Long.class);
        if (!active.contains(actor.userId())) throw new AdminFailure(403,"ADMIN_REQUIRED");
        return AdminMutationService.idempotencyKey(key);
    }

    private String reviewVersion(long id, String state) { return reads.hash(List.of("catalog-review",id,state)); }
    private static String precondition(String match) {
        if (match==null || match.isBlank()) throw new AdminFailure(428,"PRECONDITION_REQUIRED","Thiếu phiên bản. Hãy tải lại.");
        if (!match.matches("\"[a-f0-9]{64}\"")) throw invalid();
        return match.substring(1,65);
    }
    static boolean unchanged(Target base, Map<String,Object> proposed) {
        if (!base.kind().equals("prices")) return base.values().equals(proposed);
        // The source stores DECIMAL, whereas validated VND amounts are integral Java longs.
        return base.values().keySet().equals(proposed.keySet()) && proposed.entrySet().stream().allMatch(field ->
                base.values().get(field.getKey()) instanceof Number original
                && new BigDecimal(original.toString()).compareTo(new BigDecimal(field.getValue().toString())) == 0);
    }

    static Map<String,Object> validate(Target target,JsonNode changes) {
        shape(changes,target.values().keySet());
        Map<String,Object> next=new LinkedHashMap<>();
        switch (target.kind()) {
            case "recipes" -> {
                next.put("title",required(changes.get("title"),180));
                var steps=changes.get("steps");
                if (!steps.isArray() || steps.isEmpty() || steps.size()>40) throw invalid();
                List<String> result=new ArrayList<>();
                for (var step:steps) result.add(required(step,800));
                next.put("steps",result);
            }
            case "prices" -> {
                long last=0;
                for (var field:List.of("lower","reference","upper")) {
                    if (!changes.has(field)) continue;
                    JsonNode value=changes.get(field);
                    if (!value.isIntegralNumber() || !value.canConvertToLong() || value.longValue()<1
                            || value.longValue()>100_000_000 || value.longValue()<last)
                        throw new AdminFailure(400,"INVALID_PRICE","Giá phải là số nguyên dương, tăng dần từ thấp đến cao.");
                    last=value.longValue();
                    next.put(field,last);
                }
            }
            case "sources" -> next.put("nutritionSource",required(changes.get("nutritionSource"),1000));
            default -> throw invalid();
        }
        return next;
    }
    private static String required(JsonNode value,int limit) {
        if (value==null || !value.isString()) throw invalid();
        var result=value.asString().strip();
        if (result.isEmpty() || result.length()>limit || result.chars().anyMatch(Character::isISOControl)) throw invalid();
        return result;
    }
    private static void shape(JsonNode body,Set<String> fields) {
        if (body==null || !body.isObject() || !fields.equals(body.propertyNames())) throw invalid();
    }
    private static AdminFailure invalid() {return new AdminFailure(400,"INVALID_ADMIN_REQUEST","Vui lòng kiểm tra các trường của đề xuất.");}
    private static AdminFailure conflict() {return new AdminFailure(409,"VERSION_CONFLICT","Đề xuất hoặc dữ liệu đã thay đổi. Hãy tải lại trước khi tiếp tục.");}
}
