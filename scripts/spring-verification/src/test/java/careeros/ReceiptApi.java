package careeros;

import jakarta.persistence.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.io.Serializable;
import java.net.URI;
import java.security.Principal;
import java.util.*;
import org.springframework.dao.DataAccessException;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.http.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

record ReceiptKey(String tenant,String ref) implements Serializable {}
@Cacheable
@org.hibernate.annotations.Cache(usage=org.hibernate.annotations.CacheConcurrencyStrategy.READ_WRITE)
@Entity @Table(name="receipts") @IdClass(ReceiptKey.class)
class ReceiptRow {
    @Id String tenant;
    @Id String ref;
    int cents;
    String memo;
    String review;
    @Version int revision;
}
record NewReceipt(@NotBlank @Pattern(regexp="[A-Z0-9-]{1,32}") String ref,
                  @Positive int cents, @Size(max=120) String memo) {}
record ReceiptView(String ref,int cents,String memo) {}
interface ReceiptRepository extends JpaRepository<ReceiptRow,ReceiptKey> {
    Optional<ReceiptView> findByTenantAndRef(String tenant,String ref);
    @Query("select new careeros.ReceiptView(r.ref,r.cents,r.memo) from ReceiptRow r where r.tenant=:tenant and r.cents>=:min")
    List<ReceiptView> report(String tenant,int min,Pageable page);
}

record Accepted(ReceiptView receipt,boolean created) {}
class ReceiptFailure extends RuntimeException {
    final int status;
    ReceiptFailure(int status,String code){super(code); this.status=status;}
}
class ReceiptService {
    private final ReceiptRepository repo;
    private final JdbcTemplate jdbc;
    ReceiptService(ReceiptRepository repo,JdbcTemplate jdbc){this.repo=repo;this.jdbc=jdbc;}

    @Transactional
    public Accepted create(String tenant,NewReceipt input){
        int n=jdbc.update("""
            insert into receipts(tenant,ref,cents,memo) values(?,?,?,?)
            on conflict(tenant,ref) do nothing
            """,tenant,input.ref(),input.cents(),input.memo());
        var current=get(tenant,input.ref());
        if(current.cents()!=input.cents() || !Objects.equals(current.memo(),input.memo()))
            throw new ReceiptFailure(409,"receipt_conflict");
        if(n==1) jdbc.update("insert into pending_dispatch values(?,?)",tenant,input.ref());
        return new Accepted(current,n==1);
    }
    @Transactional(readOnly=true)
    public ReceiptView get(String tenant,String ref){
        return repo.findByTenantAndRef(tenant,ref)
            .orElseThrow(()->new ReceiptFailure(404,"receipt_missing"));
    }
    @Transactional(readOnly=true)
    public List<ReceiptView> list(String tenant,int min,int page,int size,String order){
        if(min<0 || page<0 || page>10000 || size<1 || size>50 || !Set.of("asc","desc").contains(order))
            throw new ReceiptFailure(400,"invalid_page");
        return repo.report(tenant,min,PageRequest.of(page,size,Sort.by(Sort.Direction.fromString(order),"ref")));
    }
}

@RestController @RequestMapping("/receipts")
class ReceiptApi {
    private final ReceiptService service;
    ReceiptApi(ReceiptService service){this.service=service;}
    @PostMapping ResponseEntity<ReceiptView> post(Principal user,@Valid @RequestBody NewReceipt dto){
        var result=service.create(user.getName(),dto);
        return result.created()?ResponseEntity.created(URI.create("/receipts/"+dto.ref())).body(result.receipt())
                               :ResponseEntity.ok(result.receipt());
    }
    @GetMapping("/{ref}") ReceiptView one(Principal user,@PathVariable String ref){
        return service.get(user.getName(),ref);
    }
    @GetMapping List<ReceiptView> list(Principal user,@RequestParam(defaultValue="0") int min,
            @RequestParam(defaultValue="0") int page,@RequestParam(defaultValue="20") int size,
            @RequestParam(defaultValue="asc") String order){
        return service.list(user.getName(),min,page,size,order);
    }
    @ExceptionHandler(ReceiptFailure.class)
    ResponseEntity<OrderErrors.ErrorBody> failed(ReceiptFailure e){
        return ResponseEntity.status(e.status).body(new OrderErrors.ErrorBody(e.getMessage()));
    }
    @ExceptionHandler(org.springframework.web.method.annotation.MethodArgumentTypeMismatchException.class)
    ResponseEntity<OrderErrors.ErrorBody> invalidPage(){
        return ResponseEntity.badRequest().body(new OrderErrors.ErrorBody("invalid_page"));
    }
    @ExceptionHandler({DataAccessException.class,org.springframework.transaction.TransactionException.class})
    ResponseEntity<OrderErrors.ErrorBody> unavailable(){
        return ResponseEntity.status(503).body(new OrderErrors.ErrorBody("storage_failure"));
    }
}
