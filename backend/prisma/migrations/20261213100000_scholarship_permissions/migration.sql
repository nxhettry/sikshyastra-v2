-- Scholarship endpoints now require their own permissions. Schools that
-- customised role permissions keep their override rows, so grant the new keys
-- wherever the closest existing accounting permission is already granted.
UPDATE "RolePermission"
SET "permissions" = array_append("permissions", 'accounting:scholarships:view')
WHERE 'accounting:students:view' = ANY("permissions")
  AND NOT ('accounting:scholarships:view' = ANY("permissions"));

UPDATE "RolePermission"
SET "permissions" = array_append("permissions", 'accounting:scholarships:manage')
WHERE 'accounting:fee_rules:manage' = ANY("permissions")
  AND NOT ('accounting:scholarships:manage' = ANY("permissions"));
