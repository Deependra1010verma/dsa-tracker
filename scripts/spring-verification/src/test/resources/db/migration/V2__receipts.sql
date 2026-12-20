CREATE TABLE receipts (
  tenant varchar(64) NOT NULL, ref varchar(32) NOT NULL,
  cents integer NOT NULL CHECK(cents>0), memo varchar(120),
  revision integer NOT NULL DEFAULT 0,
  PRIMARY KEY(tenant,ref)
);
CREATE TABLE pending_dispatch (
  tenant varchar(64), ref varchar(32),
  PRIMARY KEY(tenant,ref),
  FOREIGN KEY(tenant,ref) REFERENCES receipts(tenant,ref)
);
