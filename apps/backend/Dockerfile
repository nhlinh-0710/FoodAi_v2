FROM maven:3.9.11-eclipse-temurin-21 AS build
WORKDIR /build
COPY pom.xml .
COPY src ./src
RUN --mount=type=cache,target=/root/.m2 mvn -B -DskipTests package
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
RUN mkdir -p /app/data/uploads && chown -R 10001:10001 /app
COPY --from=build --chown=10001:10001 /build/target/*.jar app.jar
USER 10001
HEALTHCHECK --interval=6s --timeout=4s --start-period=55s CMD wget -Y off -q -O /dev/null http://127.0.0.1:8080/api/health || exit 1
ENTRYPOINT ["java","-XX:MaxRAMPercentage=68","-jar","app.jar"]
