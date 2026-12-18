package com.foodai.backend.cooking;
import com.foodai.backend.auth.CurrentUser;
import com.foodai.backend.recommendation.CookHomeDishContract.PantryItem;
import com.foodai.backend.recommendation.HitlCookHomeService;
import com.foodai.backend.exception.FoodApiException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import tools.jackson.databind.ObjectMapper;

@RestController
@RequestMapping("/api/v1/kitchen")
public class KitchenController {
    public record Plan(@NotNull @Positive Long recipeId,@Min(1) @Max(20) int people,
        @Size(max=100) @NotNull List<@Valid @NotNull PantryItem> pantry,
        @Size(max=150) @NotNull Set<@NotBlank @Size(max=130) String> checked,
        @Min(0) long revision){}
    private final JdbcTemplate db;
    private final ObjectMapper json;
    private final HitlCookHomeService catalog;
    public KitchenController(JdbcTemplate db,ObjectMapper json,HitlCookHomeService catalog) {
        this.db=db;this.json=json;this.catalog=catalog;
    }
    @GetMapping
    public List<Plan> plans(@AuthenticationPrincipal CurrentUser actor) {
        return db.query("SELECT * FROM kitchen_plans WHERE user_id=? ORDER BY recipe_id",(rs,i)->
            new Plan(rs.getLong("recipe_id"),rs.getInt("people"),
                List.of(json.readValue(rs.getString("pantry"),PantryItem[].class)),
                Set.of(json.readValue(rs.getString("checked_items"),String[].class)),rs.getLong("revision")),actor.userId());
    }
    @PutMapping
    @Transactional
    public Plan save(@AuthenticationPrincipal CurrentUser actor,@Valid @RequestBody Plan p) {
        if (p.recipeId()==null || catalog.catalog().recipes().stream().noneMatch(r->r.recipeId()==p.recipeId()))
            throw new FoodApiException(HttpStatus.BAD_REQUEST,"Công thức không tồn tại.");
        var spec = catalog.dish(null,new com.foodai.backend.recommendation.CookHomeDishContract.Request(
                null,p.recipeId(),p.people(),null,List.of(),true));
        var allowed = new HashSet<String>();
        var units = new HashMap<String,String>();
        for(var line:spec.ingredients()){
            allowed.add(line.ingredientKey());
            units.put(line.ingredientKey(),line.unit());
        }
        for(var step:spec.steps()) allowed.add("step"+step.stepNumber());
        if (!allowed.containsAll(p.checked())) throw new FoodApiException(HttpStatus.BAD_REQUEST,"Mục đánh dấu không thuộc công thức.");
        var seen = new HashSet<String>();
        for(var item:p.pantry()) {
            if(!seen.add(item.ingredientKey()) || !item.unit().equals(units.get(item.ingredientKey()))
                    || item.quantity().compareTo(java.math.BigDecimal.valueOf(10000000))>0)
                throw new FoodApiException(HttpStatus.BAD_REQUEST,"Kiểm tra đơn vị và nguyên liệu trong kho.");
        }
        db.queryForObject("SELECT id FROM users WHERE id=? FOR UPDATE",Long.class,actor.userId());
        var version=db.queryForList("SELECT revision FROM kitchen_plans WHERE user_id=? AND recipe_id=? FOR UPDATE",Long.class,actor.userId(),p.recipeId());
        if(p.revision()!=(version.isEmpty()?0:version.getFirst()))
            throw new FoodApiException(HttpStatus.CONFLICT,"Kế hoạch đã thay đổi. Vui lòng tải lại.");
        String pantry=json.writeValueAsString(p.pantry()), checked=json.writeValueAsString(p.checked());
        if(version.isEmpty()) db.update("INSERT INTO kitchen_plans VALUES(?,?,?,?,?,1)",actor.userId(),p.recipeId(),p.people(),pantry,checked);
        else db.update("UPDATE kitchen_plans SET people=?,pantry=?,checked_items=?,revision=revision+1 WHERE user_id=? AND recipe_id=?",p.people(),pantry,checked,actor.userId(),p.recipeId());
        return new Plan(p.recipeId(),p.people(),p.pantry(),p.checked(),p.revision()+1);
    }
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@AuthenticationPrincipal CurrentUser actor,@PathVariable long id,@RequestParam long revision){
        if(db.update("DELETE FROM kitchen_plans WHERE user_id=? AND recipe_id=? AND revision=?",actor.userId(),id,revision)!=1)
            throw new FoodApiException(HttpStatus.CONFLICT,"Không thể xóa phiên bản này.");
    }
}
