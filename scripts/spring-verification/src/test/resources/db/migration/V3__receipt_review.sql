ALTER TABLE receipts ADD COLUMN review varchar(80);
CREATE TABLE notifications (
  tenant varchar(64) NOT NULL, ref varchar(32) NOT NULL,
  PRIMARY KEY(tenant,ref)
);
