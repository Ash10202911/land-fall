-- Quote details: shipping line (or airline), over-dimension cargo and piece count on a job, and quote
-- lines that can cover pickup/origin and the main freight. No existing rule is relaxed: every new job
-- column is public on the board like the rest of a job, and sealed quotes are unchanged.

alter table public.jobs
  add column shipping_line  text check (shipping_line is null or char_length(btrim(shipping_line)) between 2 and 60),
  add column over_dimension boolean not null default false,
  add column dimensions     text check (dimensions is null or char_length(btrim(dimensions)) between 3 and 200),
  add column pieces         integer check (pieces is null or pieces between 1 and 100000);

alter table public.jobs
  add constraint jobs_over_dimension_needs_size check (not over_dimension or dimensions is not null);

grant insert (shipping_line, over_dimension, dimensions, pieces) on public.jobs to authenticated;

-- Pickup and freight are what EXW, FCA, FAS and FOB jobs ask forwarders to price.
alter table public.quote_lines drop constraint quote_lines_category_check;
alter table public.quote_lines
  add constraint quote_lines_category_check
    check (category in ('pickup', 'freight', 'destination', 'customs', 'delivery', 'other'));
