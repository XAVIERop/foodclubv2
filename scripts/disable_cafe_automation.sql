-- Disable Cafe Automation
-- This script unschedules all automatic cafe opening/closing cron jobs
-- Run this to temporarily disable the automation system

DO $$
DECLARE
    job_record RECORD;
    unscheduled_count INTEGER := 0;
BEGIN
    RAISE NOTICE 'Starting to disable cafe automation...';
    
    -- List of all possible cafe automation job names
    -- Try to unschedule each one (won't fail if they don't exist)
    FOR job_record IN 
        SELECT jobname 
        FROM cron.job 
        WHERE jobname LIKE '%cafe%' 
           OR jobname LIKE '%reopen%' 
           OR jobname LIKE '%close%'
           OR jobname = 'auto-close-cafes-2am'
           OR jobname = 'auto-reopen-cafes-11am'
           OR jobname = 'close-cafes-2am'
           OR jobname = 'reopen-cafes-11am'
           OR jobname = 'reopen-cafes-11am'
           OR jobname = 'auto-close-cafes-2am-ist'
           OR jobname = 'auto-reopen-cafes-11am-ist'
           OR jobname = 'auto-reopen-regular-cafes-11am-ist'
           OR jobname = 'auto-reopen-late-night-cafes-11pm-ist'
    LOOP
        BEGIN
            PERFORM cron.unschedule(job_record.jobname);
            unscheduled_count := unscheduled_count + 1;
            RAISE NOTICE 'Successfully unscheduled job: %', job_record.jobname;
        EXCEPTION WHEN OTHERS THEN
            RAISE NOTICE 'Could not unschedule job % (may not exist): %', job_record.jobname, SQLERRM;
        END;
    END LOOP;
    
    -- Also try to unschedule by exact names (in case the above query didn't catch them)
    BEGIN
        PERFORM cron.unschedule('auto-close-cafes-2am-ist');
        unscheduled_count := unscheduled_count + 1;
        RAISE NOTICE 'Successfully unscheduled: auto-close-cafes-2am-ist';
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'Job auto-close-cafes-2am-ist does not exist or already removed';
    END;
    
    BEGIN
        PERFORM cron.unschedule('auto-reopen-cafes-11am-ist');
        unscheduled_count := unscheduled_count + 1;
        RAISE NOTICE 'Successfully unscheduled: auto-reopen-cafes-11am-ist';
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'Job auto-reopen-cafes-11am-ist does not exist or already removed';
    END;
    
    BEGIN
        PERFORM cron.unschedule('auto-reopen-regular-cafes-11am-ist');
        unscheduled_count := unscheduled_count + 1;
        RAISE NOTICE 'Successfully unscheduled: auto-reopen-regular-cafes-11am-ist';
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'Job auto-reopen-regular-cafes-11am-ist does not exist or already removed';
    END;
    
    BEGIN
        PERFORM cron.unschedule('auto-reopen-late-night-cafes-11pm-ist');
        unscheduled_count := unscheduled_count + 1;
        RAISE NOTICE 'Successfully unscheduled: auto-reopen-late-night-cafes-11pm-ist';
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'Job auto-reopen-late-night-cafes-11pm-ist does not exist or already removed';
    END;
    
    BEGIN
        PERFORM cron.unschedule('auto-close-cafes-2am');
        unscheduled_count := unscheduled_count + 1;
        RAISE NOTICE 'Successfully unscheduled: auto-close-cafes-2am';
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'Job auto-close-cafes-2am does not exist or already removed';
    END;
    
    BEGIN
        PERFORM cron.unschedule('auto-reopen-cafes-11am');
        unscheduled_count := unscheduled_count + 1;
        RAISE NOTICE 'Successfully unscheduled: auto-reopen-cafes-11am';
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'Job auto-reopen-cafes-11am does not exist or already removed';
    END;
    
    BEGIN
        PERFORM cron.unschedule('reopen-cafes-11am');
        unscheduled_count := unscheduled_count + 1;
        RAISE NOTICE 'Successfully unscheduled: reopen-cafes-11am';
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'Job reopen-cafes-11am does not exist or already removed';
    END;
    
    BEGIN
        PERFORM cron.unschedule('close-cafes-2am');
        unscheduled_count := unscheduled_count + 1;
        RAISE NOTICE 'Successfully unscheduled: close-cafes-2am';
    EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'Job close-cafes-2am does not exist or already removed';
    END;
    
    RAISE NOTICE '';
    RAISE NOTICE '✅ Disabled % cafe automation cron job(s)', unscheduled_count;
    RAISE NOTICE 'Cafe automation is now OFF. Cafes will not automatically open/close.';
    RAISE NOTICE '';
    RAISE NOTICE 'Note: The automation functions still exist in the database but are not scheduled.';
    RAISE NOTICE 'To re-enable automation, run the setup scripts again.';
    
END $$;

-- Show remaining cron jobs (if any)
SELECT 'Remaining cron jobs (should be none related to cafes):' as info;
SELECT 
    jobname,
    schedule,
    command,
    active
FROM cron.job
WHERE jobname LIKE '%cafe%' 
   OR jobname LIKE '%reopen%' 
   OR jobname LIKE '%close%'
ORDER BY jobname;

-- Verify no cafe automation jobs are active
DO $$
DECLARE
    remaining_jobs INTEGER;
BEGIN
    SELECT COUNT(*) INTO remaining_jobs
    FROM cron.job
    WHERE jobname LIKE '%cafe%' 
       OR jobname LIKE '%reopen%' 
       OR jobname LIKE '%close%';
    
    IF remaining_jobs = 0 THEN
        RAISE NOTICE '✅ SUCCESS: All cafe automation jobs have been disabled.';
    ELSE
        RAISE WARNING '⚠️ WARNING: % cafe automation job(s) still remain. Please check manually.', remaining_jobs;
    END IF;
END $$;




