// This exercise uses a real servlet session held only by the exercise gateway.
export const ledgerController = `
@RestController class Api {
 @Autowired JdbcTemplate db;
 @PostMapping("/api/session")
 ResponseEntity<Void> login(jakarta.servlet.http.HttpSession s){
  s.setAttribute("customer","team-a");
  return ResponseEntity.noContent().build();
 }
 @DeleteMapping("/api/session")
 ResponseEntity<Void> logout(jakarta.servlet.http.HttpSession s){
  s.invalidate();
  return ResponseEntity.noContent().build();
 }
 @GetMapping("/api/receipts")
 ResponseEntity<?> page(jakarta.servlet.http.HttpSession s,@RequestParam int page){
  if(s.getAttribute("customer")==null)return ResponseEntity.status(401).build();
  if(page<0||page>2)return ResponseEntity.badRequest().build();
  return ResponseEntity.ok(db.queryForList("select id,amount,revision from entries where owner=? and active order by id limit 1 offset ?",s.getAttribute("customer"),page));
 }
 @PostMapping("/api/receipts")
 ResponseEntity<?> create(jakarta.servlet.http.HttpSession s,@RequestParam int amount){
  if(s.getAttribute("customer")==null)return ResponseEntity.status(401).build();
  if(amount<1||amount>5000)return ResponseEntity.unprocessableEntity().build();
  int created=db.update("insert into entries values ('R1',?,?,0,true) on conflict do nothing",s.getAttribute("customer"),amount);
  return ResponseEntity.status(created==1?201:409).build();
 }
 @PutMapping("/api/receipts")
 ResponseEntity<?> edit(jakarta.servlet.http.HttpSession s,@RequestParam int amount,@RequestParam int v){
  if(s.getAttribute("customer")==null)return ResponseEntity.status(401).build();
  if(amount<1||amount>5000)return ResponseEntity.unprocessableEntity().build();
  return ResponseEntity.status(db.update("update entries set amount=?,revision=revision+1 where id='R1' and owner=? and revision=?",amount,s.getAttribute("customer"),v)==1?200:409).build();
 }
}`;
export const ledger = `import {useState} from "react";
type Receipt={id:string,amount:number,revision:number};
export default function Ledger(){
 const [row,set]=useState<Receipt>(),[n,type]=useState(""),[status,say]=useState(""),[page,move]=useState(0);
 async function load(i:number){
  const r=await fetch("/api/receipts?page="+i);
  if(r.status===401){set(undefined);say("Session expired");return}
  const rows:Receipt[]=await r.json();
  set(rows[0]);move(i);say("")
 }
 async function write(edit:boolean){
  const r=await fetch("/api/receipts?amount="+Number(n)+(edit?"&v="+row!.revision:""),{method:edit?"PUT":"POST"});
  if(r.status===401){set(undefined);say("Session expired");return}
  if(r.status===422){say("Invalid amount");return}
  if(!r.ok){say("Refresh required");return}
  await load(2)
 }
 return <>
 {!row?<button onClick={async()=>{await fetch("/api/session",{method:"POST"});await load(0)}}>Sign in</button>:<>
 <p>{row.id} · {row.amount}</p>
 <button onClick={()=>load(page+1)} disabled={page===2}>Next</button>
 <button onClick={()=>load(page-1)} disabled={page===0}>Previous</button>
 <label>Cents<input value={n} onChange={e=>type(e.target.value)}/></label>
 <button onClick={()=>write(false)}>Create</button>
 {row.id==="R1"&&<button onClick={()=>write(true)}>Update</button>}
 <button onClick={async()=>{await fetch("/api/session",{method:"DELETE"});await load(page)}}>Expire session</button>
 </>}
 <output>{status}</output>
 </>
}`;
export const ledgerBrief =
  "Sign in via POST /api/session (204). GET /api/receipts?page=0 returns one {id,amount,revision} in an array. Display ID · AMOUNT with Next and Previous. Input Cents and Create submit POST /api/receipts?amount=N (201 creates R1 on page 2, 422 shows Invalid amount). Update via PUT /api/receipts?amount=N&v=REVISION (200). Reload R1 after each successful write. Expire session via DELETE /api/session then retry a read. On 401 hide private rows, show Session expired and allow sign-in again.";
