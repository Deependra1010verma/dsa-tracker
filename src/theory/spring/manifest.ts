export const springTrack = [
  "spring",
  "Spring Boot",
  30,
  `
boot|Spring Boot application startup|Identify the application context and startup lifecycle|trace|foundation|oop:classes
di|Dependency injection|Replace hidden construction with explicit dependencies|code|foundation|boot,oop:composition
beans|Bean lifecycle and scopes|Select scope and reason about initialization order|trace|practical|di
autoconfig|Auto-configuration|Explain why a conditional configuration applies or backs off|trace|practical|boot,beans
configuration|Externalized configuration|Resolve configuration values by source and environment|simulation|practical|boot
profiles|Profiles and deployment settings|Keep environment-specific decisions outside business logic|comparison|practical|configuration
mvc|MVC request dispatch|Trace a request into a controller and response converter|trace|practical|boot,autoconfig,net:http
validation|Input validation|Place field-level and cross-field checks at the boundary|code|practical|mvc
errors|HTTP error mapping|Map domain failures to stable API error responses|code|practical|validation
service|Service layer boundaries|Keep orchestration and domain rules away from transport|flow|practical|mvc,di,errors
transactions|Transactions and proxies|Identify when a transactional boundary is applied|trace|advanced|service,db:transactions,hibernate:transactions
propagation|Transaction propagation|Predict a nested call's transaction participation|simulation|advanced|transactions
repositories|Repository contracts|Define persistence operations that reflect aggregate access|code|practical|transactions,hibernate:queries
pagination|API pagination|Expose bounded results with stable ordering|code|practical|repositories,db:pagination
security-boundary|Authentication and authorization|Trace an authenticated request through access decisions|flow|practical|mvc
security-filters|Security filter chains|Place authentication and authorization actions in request flow|trace|advanced|security-boundary
cors|CORS and browser credentials|Explain preflight handling and origin configuration|comparison|practical|security-boundary,net:url
csrf|CSRF with cookie sessions|Choose request protections for a browser session|story|practical|security-boundary
testing|Service and slice testing|Choose a test boundary for validation and persistence behavior|comparison|practical|service
integration-tests|Integration tests with disposable services|Verify wiring using isolated infrastructure and repeatable fixtures|code|practical|testing
actuator|Actuator and health signals|Expose only operational endpoints needed by deploy tooling|infographic|practical|boot
metrics|Metrics traces and logs|Correlate request outcomes without leaking sensitive data|story|practical|actuator
async|Asynchronous service boundaries|Choose an executor and propagate request context explicitly|trace|advanced|service,java:executors
events|Application events|Separate in-process notifications from durable delivery|comparison|advanced|transactions
cache|Application caching|Choose a key scope and invalidation rule|simulation|practical|service
resilience|Timeouts and resilience|Contain dependency failures using bounded time and retry rules|story|advanced|net:timeouts,service
idempotency|Idempotent API commands|Design a replay-safe write with a stable request identifier|simulation|advanced|transactions
deployment|Packaging and graceful shutdown|Stop accepting work and drain bounded requests before exit|trace|practical|boot,actuator
security-testing|Authorization regression tests|Verify routing and ownership with separate users|code|advanced|integration-tests,security-filters
spring-interview|Spring backend interview|Defend a consistent observable booking API end to end|interview|advanced|idempotency,metrics,validation,pagination,integration-tests,hibernate:orm-interview
`,
] as const;
