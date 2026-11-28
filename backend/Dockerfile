# ---------- Build stage: compile the Spring Boot jar with Maven ----------
FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /app
COPY pom.xml .
RUN mvn -q -B dependency:go-offline
COPY src ./src
RUN mvn -q -B package -DskipTests

# ---------- Run stage: small JRE image ----------
FROM eclipse-temurin:17-jre
WORKDIR /app
COPY --from=build /app/target/insurance-admin-api.jar app.jar
# Keeps memory within Render's free 512 MB instance
ENV JAVA_OPTS="-XX:MaxRAMPercentage=70 -XX:+UseSerialGC -Xss512k"
EXPOSE 8080
ENTRYPOINT ["sh", "-c", "java $JAVA_OPTS -jar app.jar"]
