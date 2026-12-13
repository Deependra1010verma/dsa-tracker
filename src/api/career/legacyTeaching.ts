// Original public wording for historical edition-one rounds when a teaching explanation changes.
export const originalTeaching: Readonly<Record<string, string>> = {
  "spring:cors": "CORS is browser enforcement of cross-origin access to responses and may include a preflight. Process CORS before authentication may reject a credential-free preflight. Configure precise origins, methods and credential behavior for the browser app.",
  "spring:mvc": "A servlet container calls filters before dispatch. Spring MVC resolves a handler and arguments. A message converter reads JSON into a DTO and validation can reject it before the controller body runs. Then the controller delegates to a service and serializes the result.",
  "lld:commands": "A command captures an intention with the inputs necessary to execute it. Replaying is safe only when the identity is scoped, stored durably when needed, and bound to the normalized command."
};
