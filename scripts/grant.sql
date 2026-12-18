START TRANSACTION;
SELECT id INTO @fresh FROM users WHERE id=@uid AND role='USER' AND account_status='ACTIVE' AND token_version=0 FOR UPDATE;
UPDATE users SET role='ADMIN',token_version=token_version+1,updated_at=UTC_TIMESTAMP(3) WHERE id=@fresh;
INSERT INTO audit_logs(actor_user_id,actor_email,action_code,object_type,object_id,outcome,details_json,created_at)
SELECT id,email,'LOCAL_ADMIN_BOOTSTRAP','users',id,'SUCCESS',JSON_OBJECT('via','local-cli'),UTC_TIMESTAMP(3)
FROM users WHERE id=@fresh AND role='ADMIN';
COMMIT;
SELECT COUNT(*) FROM users WHERE id=@fresh AND role='ADMIN';
