package careeros;

import java.security.Principal;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.bind.annotation.*;

@RestController @RequestMapping("/kits")
class KitApi {
    record Order(com.fasterxml.jackson.databind.JsonNode units){}
    record Result(String key,int units,String state){}
    private final JdbcTemplate db;
    private final TransactionTemplate tx;
    KitApi(JdbcTemplate db,TransactionTemplate tx){this.db=db;this.tx=tx;}

    @PostMapping("/{key}")
    ResponseEntity<Result> reserve(Principal user,@PathVariable String key,@RequestBody Order order){
        var raw=order.units();
        if(raw==null || !raw.isIntegralNumber() || !raw.canConvertToInt() || raw.asInt()<1 || raw.asInt()>10 || !key.matches("[A-Z0-9]{1,16}"))
            return ResponseEntity.badRequest().build();
        int units=raw.asInt();
        String owner=user.getName();
        return tx.execute(status->{
            int claimed=db.update("""
                insert into holds(owner,k,units,state) values(?,?,?,'HELD')
                on conflict(owner,k) do nothing
                """,owner,key,units);
            if(claimed==0){
                var saved=lookup(owner,key);
                return saved.units()==units?ResponseEntity.ok(saved):ResponseEntity.status(409).build();
            }
            // All writers acquire stock in the same order.
            for(String sku:new String[]{"CABLE","SENSOR"}){
                int count=units*(sku.equals("CABLE")?2:1);
                if(db.update("update stock set n=n-? where sku=? and n>=?",count,sku,count)!=1){
                    status.setRollbackOnly();
                    return ResponseEntity.status(409).build();
                }
            }
            return ResponseEntity.status(201).body(lookup(owner,key));
        });
    }

    private Result lookup(String owner,String key){
        return db.query("select units,state from holds where owner=? and k=?",
            (rs,i)->new Result(key,rs.getInt(1),rs.getString(2)),owner,key)
            .stream().findFirst().orElse(null);
    }
    @GetMapping("/{key}")
    ResponseEntity<Result> get(Principal user,@PathVariable String key){
        return ResponseEntity.ofNullable(lookup(user.getName(),key));
    }
    @DeleteMapping("/{key}")
    ResponseEntity<Result> cancel(Principal user,@PathVariable String key){
        String owner=user.getName();
        return tx.execute(status->{
            int changed=db.update("update holds set state='CANCELLED' where owner=? and k=? and state='HELD'",owner,key);
            var saved=lookup(owner,key);
            if(changed==1){
                db.update("update stock set n=n+? where sku='CABLE'",2*saved.units());
                db.update("update stock set n=n+? where sku='SENSOR'",saved.units());
            }
            return ResponseEntity.ofNullable(saved);
        });
    }
}
