FROM careeros-browser:2
COPY grade.mjs worker.mjs /opt/studio/
LABEL careeros.delivery="1" careeros.stable-sort="1"
