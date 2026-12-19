FROM maven:3.9.11-eclipse-temurin-21 AS build
WORKDIR /build
COPY pom.xml .
COPY src ./src
RUN --mount=type=cache,target=/root/.m2 <<'BUILD'
set -eu
for delay in 0 30 60; do
    if [ "$delay" -gt 0 ]; then
        echo "Maven Central rate limit, waiting ${delay}s before retry"
        sleep "$delay"
    fi
    if mvn -B -U -ntp -DskipTests package > /tmp/build.log 2>&1; then
        cat /tmp/build.log
        exit 0
    fi
    cat /tmp/build.log
    grep -Eq 'status code: 429|429 Too Many Requests' /tmp/build.log || exit 1
done
exit 1
BUILD
FROM eclipse-temurin:21-jre-alpine
RUN apk upgrade --no-cache
WORKDIR /app
RUN mkdir -p /app/data/uploads && chown -R 10001:10001 /app
COPY --from=build --chown=10001:10001 /build/target/*.jar app.jar
USER 10001
HEALTHCHECK --interval=6s --timeout=4s --start-period=55s CMD wget -Y off -q -O /dev/null http://127.0.0.1:8080/api/health || exit 1
ENTRYPOINT ["java","-XX:MaxRAMPercentage=68","-jar","app.jar"]
