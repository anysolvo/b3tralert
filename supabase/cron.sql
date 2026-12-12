-- Replace PROJECT_REF and CRON_SECRET (same value you set with `supabase secrets set CRON_SECRET=...`) before running.
select cron.schedule('check-price','30 seconds',$$
 select net.http_post(url:='https://PROJECT_REF.supabase.co/functions/v1/check-price',
  headers:='{"Content-Type":"application/json","x-cron-secret":"CRON_SECRET"}'::jsonb,
  body:='{}'::jsonb, timeout_milliseconds:=20000) $$);
select cron.schedule('watchdog','* * * * *',$$
 select net.http_post(url:='https://PROJECT_REF.supabase.co/functions/v1/check-price',
  headers:='{"Content-Type":"application/json","x-cron-secret":"CRON_SECRET"}'::jsonb,
  body:='{"mode":"watchdog"}'::jsonb, timeout_milliseconds:=20000) $$);
select cron.schedule('cleanup','0 3 * * *',$$
 delete from price_history where ts < now() - interval '7 days';
 delete from alert_logs where created_at < now() - interval '60 days';
 delete from cron.job_run_details where end_time < now() - interval '3 days' $$);
