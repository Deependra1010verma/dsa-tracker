# Context is the staged Maven project. Supply the already tested artifact.
FROM eclipse-temurin:21-jdk AS check
WORKDIR /work
COPY target/receipt-delivery-1.jar app.jar
RUN jar tf app.jar | grep -Fx 'BOOT-INF/classes/careeros/ReceiptApi.class'

FROM eclipse-temurin:21-jre
WORKDIR /srv
COPY --from=check /work/app.jar app.jar
ENV SERVER_ADDRESS=0.0.0.0
USER 10001:10001
EXPOSE 8080
ENTRYPOINT ["java","-XX:MaxRAMPercentage=50","-jar","app.jar"]
