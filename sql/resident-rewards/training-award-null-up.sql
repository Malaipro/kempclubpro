-- Incremental KEMP patch. Run only after resident-rewards/up.sql is installed.
-- Preserve the installed function, including its other logic, owner and ACL.
BEGIN;

DO $patch$
DECLARE
  v_function regprocedure := to_regprocedure('public._resident_apply_training_award(uuid,uuid,boolean,uuid)');
  v_definition text;
  v_old constant text := 'OR v_event.club_kind NOT IN (''training_bjj'', ''training_ofp'', ''training_kick'') THEN';
  v_new constant text := 'OR v_event.club_kind IS NULL' || E'\n     ' || v_old;
BEGIN
  IF v_function IS NULL THEN
    RAISE EXCEPTION 'Install resident rewards before applying the training kind NULL patch';
  END IF;

  v_definition := pg_get_functiondef(v_function);
  IF array_length(string_to_array(v_definition, v_old), 1) IS DISTINCT FROM 2 THEN
    RAISE EXCEPTION 'Unexpected training award guard; review the installed definition before applying this patch';
  END IF;
  IF strpos(v_definition, v_new) > 0 THEN
    RETURN;
  END IF;

  EXECUTE replace(v_definition, v_old, v_new);
END;
$patch$;

COMMIT;
