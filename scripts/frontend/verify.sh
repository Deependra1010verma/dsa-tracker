#!/bin/sh
set -eu
cd "$(dirname "$0")/../.."
root=$PWD
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
cp -R scripts/spring-verification/src "$work/"
cp scripts/spring-verification/pom.xml "$work/"
cp scripts/frontend/ReceiptBrowserTest.java "$work/src/test/java/careeros/"
assets="$work/src/test/resources/static"
mkdir -p "$assets" "$root/docs/images/batch-49i5"
cp scripts/frontend/index.html "$assets/"
node_modules/.bin/tsc --strict --noEmit --skipLibCheck --jsx react-jsx --target ES2022 --moduleResolution bundler --module ESNext scripts/frontend/app.tsx scripts/frontend/examples/*.tsx
node_modules/.bin/esbuild scripts/frontend/app.tsx --bundle --minify --jsx=automatic --outfile="$assets/app.js"
cp scripts/frontend/app.css "$assets/"
cd "$work"
printf '<settings/>' >settings.xml
mvn -s settings.xml -gs settings.xml "-Dmaven.repo.local=${LAB_M2:-$HOME/.m2/repository}" -B -ntp -Dtest=ReceiptBrowserTest "-Dclient.test=$root/tests/receipt-client.mjs" test
