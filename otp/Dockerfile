FROM eclipse-temurin:25-jre
ADD ./data/otp-shaded-2.10.0.jar /otp.jar
ADD ./data/mdv_gtfs.zip /data/mdv_gtfs.zip
ADD ./data/otp /data/leipzig.osm.pbf
ADD ./build-config.json /data/build-config.json
ADD ./router-config.json /data/router-config.json
RUN java -Xmx4G -jar /otp.jar --build --save /data
EXPOSE 8080
ENTRYPOINT ["java","-Xmx4G","-jar","/otp.jar","--load","--serve","/data"]
