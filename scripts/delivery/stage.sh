#!/bin/sh
set -eu
here=$(cd "$(dirname "$0")" && pwd)
src="$here/../spring-verification/src/test"
out=${1:?Supply a new staging directory}
mkdir "$out"
mkdir -p "$out/src/main/java/careeros" "$out/src/test/java/careeros" "$out/src/main/resources/db/migration"
cp "$here/pom.xml" "$out/"
cp "$here/ReceiptDeliveryApp.java" "$src/java/careeros/ReceiptApi.java" "$out/src/main/java/careeros/"
cp "$here/DeliveryTest.java" "$out/src/test/java/careeros/"
cp "$here/application.properties" "$out/src/main/resources/"
cp "$src/resources/db/migration/"V[23]*sql "$out/src/main/resources/db/migration/"
cp "$here/Dockerfile" "$here/.dockerignore" "$here/compose.yaml" "$out/"
