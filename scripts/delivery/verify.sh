#!/bin/sh
# From the checkout. No remote deployments, registries or user Maven settings.
set -eu
root=$(cd "$(dirname "$0")/../.." && pwd)
cd "$root"
: "${JAVA_HOME:?Set JAVA_HOME to a Java 21 JDK}"
export PATH="$JAVA_HOME/bin:$PATH"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
node --import tsx scripts/verify-devops.ts
python3 scripts/delivery/investigate.py
ruby scripts/delivery/check.rb
LAB_PASSWORD=sample LAB_DB_PASSWORD=sample docker compose --env-file /dev/null -f scripts/delivery/compose.yaml config --quiet
sh scripts/delivery/stage.sh "$tmp/build"
cd "$tmp/build"
printf '<settings/>' > "$tmp/settings.xml"
export MAVEN_OPTS="-Xmx512m -XX:ActiveProcessorCount=3"
build() {
  mvn -s "$tmp/settings.xml" -gs "$tmp/settings.xml" "-Dmaven.repo.local=${LAB_M2:-$HOME/.m2/repository}" -B -ntp "$@"
}
build -Pbundle package
jar tf target/receipt-delivery-1.jar | grep -Fx 'BOOT-INF/classes/careeros/ReceiptApi.class'
shasum -a 256 target/receipt-delivery-1.jar > "$tmp/package.sha256"
build -Ddelivery.jar=target/receipt-delivery-1.jar test
shasum -a 256 -c "$tmp/package.sha256"
