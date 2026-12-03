-- 001_init.sql — people, memories, tags, media, guestbook (content-model V1)

create table people (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (length(btrim(name)) > 0),
  relation_en text,
  relation_id text,
  intro_en text,
  intro_id text,
  cover_media_id uuid,
  unlisted boolean not null default false,
  sort integer not null default 0,
  created_at timestamptz not null default now(),
  constraint people_relation_required check (
    coalesce(length(btrim(relation_en)), 0) > 0
    or coalesce(length(btrim(relation_id)), 0) > 0
  )
);

create table memories (
  id uuid primary key default gen_random_uuid(),
  share_id text not null unique check (share_id ~ '^[2-9a-km-zA-HJ-NP-Z]{12}$'),
  type text not null check (type in ('photo', 'video', 'story', 'voice')),
  title_en text,
  title_id text,
  body_en text,
  body_id text,
  occurred_on date not null,
  date_precision text not null default 'day'
    check (date_precision in ('day', 'month', 'year')),
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint memories_title_required check (
    coalesce(length(btrim(title_en)), 0) > 0
    or coalesce(length(btrim(title_id)), 0) > 0
  ),
  constraint memories_month_first check (
    date_precision <> 'month' or extract(day from occurred_on) = 1
  ),
  constraint memories_year_first check (
    date_precision <> 'year'
    or (extract(month from occurred_on) = 1 and extract(day from occurred_on) = 1)
  )
);

create table tags (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  label_en text,
  label_id text,
  constraint tags_label_required check (
    coalesce(length(btrim(label_en)), 0) > 0
    or coalesce(length(btrim(label_id)), 0) > 0
  )
);

create table media (
  id uuid primary key default gen_random_uuid(),
  memory_id uuid not null references memories (id) on delete cascade,
  kind text not null check (kind in ('image', 'audio', 'youtube')),
  storage_key text,
  thumb_key text,
  youtube_id text,
  width integer check (width is null or width > 0),
  height integer check (height is null or height > 0),
  bytes bigint check (bytes is null or bytes >= 0),
  duration_s numeric(10, 2) check (duration_s is null or duration_s >= 0),
  alt_en text,
  alt_id text,
  sort integer not null default 0,
  constraint media_kind_fields check (
    (kind = 'image' and storage_key is not null and youtube_id is null)
    or (kind = 'audio' and storage_key is not null and youtube_id is null)
    or (kind = 'youtube' and youtube_id is not null and storage_key is null)
  ),
  constraint media_youtube_id check (
    youtube_id is null or youtube_id ~ '^[A-Za-z0-9_-]{11}$'
  ),
  constraint media_image_alt check (
    kind <> 'image'
    or coalesce(length(btrim(alt_en)), 0) > 0
    or coalesce(length(btrim(alt_id)), 0) > 0
  )
);

create index media_memory_sort_idx on media (memory_id, sort);

alter table people
  add constraint people_cover_media_fk
  foreign key (cover_media_id) references media (id) on delete set null;

create table memory_people (
  memory_id uuid not null references memories (id) on delete cascade,
  person_id uuid not null references people (id) on delete cascade,
  primary key (memory_id, person_id)
);

create index memory_people_person_idx on memory_people (person_id);

create table memory_tags (
  memory_id uuid not null references memories (id) on delete cascade,
  tag_id uuid not null references tags (id) on delete cascade,
  primary key (memory_id, tag_id)
);

create index memory_tags_tag_idx on memory_tags (tag_id);

create table guestbook (
  id uuid primary key default gen_random_uuid(),
  person_id uuid references people (id) on delete set null,
  name text not null check (
    length(btrim(name)) > 0 and char_length(name) <= 60
  ),
  message text not null check (
    length(btrim(message)) > 0 and char_length(message) <= 500
  ),
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  ip_hash text not null,
  created_at timestamptz not null default now()
);

create index guestbook_person_approved_idx
  on guestbook (person_id, created_at desc)
  where status = 'approved';

create table rate_events (
  ip_hash text not null,
  scope text not null,
  created_at timestamptz not null default now()
);

create index rate_events_lookup_idx
  on rate_events (ip_hash, scope, created_at);
