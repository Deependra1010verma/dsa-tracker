#!/bin/sh
# Author fixture. The interactive learner runner forks fresh databases and cannot restart a cluster.
set -eu
: "${CAREER_PG_IMAGE:?Specify the existing isolated PostgreSQL image digest}"
case "$CAREER_PG_IMAGE" in sha256:*) ;; *) exit 2 ;; esac
docker run --rm -i --pull=never --network=none --user=999:999 --read-only \
  --cap-drop=ALL --security-opt=no-new-privileges --memory=384m --cpus=1 --pids-limit=64 \
  --tmpfs=/tmp:rw,nosuid,nodev,noexec,size=256m,uid=999,gid=999,mode=700 \
  --entrypoint=sh "$CAREER_PG_IMAGE" -s <<'LAB'
set -eu
primary=/tmp/primary
restore=/tmp/restored
archive=/tmp/wal
mkdir "$archive"
initdb -D "$primary" -A trust --locale=C -E UTF8 >/dev/null
cat >> "$primary/postgresql.conf" <<CONF
listen_addresses = ''
unix_socket_directories = '/tmp'
fsync = on
synchronous_commit = on
wal_level = replica
archive_mode = on
archive_command = 'cp %p $archive/%f'
CONF
pg_ctl -D "$primary" -w start -l /tmp/primary.log >/dev/null
export PGHOST=/tmp PGUSER=postgres
psql -XAtq -v ON_ERROR_STOP=1 -c 'create table receipts(id integer primary key)'
pg_ctl -D "$primary" -m fast -w stop >/dev/null
cp -a "$primary" "$restore"
pg_ctl -D "$primary" -w start -l /tmp/primary.log >/dev/null
test "$(psql -XAtq -c 'show fsync')" = on
psql -XAtq -v ON_ERROR_STOP=1 -c 'insert into receipts values (7)' >/dev/null
psql -XAtq -v ON_ERROR_STOP=1 -c "select pg_create_restore_point('before_delete')" >/dev/null
psql -XAtq -v ON_ERROR_STOP=1 -c 'delete from receipts' >/dev/null
target_wal=$(psql -XAtq -v ON_ERROR_STOP=1 -c 'select pg_walfile_name(pg_current_wal_insert_lsn())')
psql -XAtq -c 'select pg_switch_wal()' >/dev/null
attempt=0
while [ ! -f "$archive/$target_wal" ]; do
  attempt=$((attempt+1))
  if [ "$attempt" -ge 30 ]; then cat /tmp/primary.log; exit 1; fi
  sleep .2
done
test "$(psql -XAtq -c 'select count(*) from receipts')" = 0
pg_ctl -D "$primary" -m fast -w stop >/dev/null
cat >> "$restore/postgresql.conf" <<CONF
archive_mode = off
restore_command = 'cp $archive/%f %p'
recovery_target_name = 'before_delete'
recovery_target_action = 'promote'
CONF
touch "$restore/recovery.signal"
pg_ctl -D "$restore" -w start -l /tmp/restore.log >/dev/null
test "$(psql -XAtq -c 'select pg_is_in_recovery()')" = f
test "$(psql -XAtq -c 'select id from receipts')" = 7
pg_ctl -D "$restore" -m fast -w stop >/dev/null
echo 'PostgreSQL 17 restored receipt 7 to a named point from an earlier base and archived WAL.'
LAB
