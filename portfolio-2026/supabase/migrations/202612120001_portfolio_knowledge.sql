create extension if not exists vector with schema extensions;

create table if not exists public.portfolio_knowledge (
  id text primary key,
  source_type text not null,
  title text not null,
  content text not null,
  source_path text not null,
  content_hash text not null,
  embedding extensions.vector(768) not null,
  updated_at timestamptz not null default now()
);

create index if not exists portfolio_knowledge_embedding_idx
  on public.portfolio_knowledge
  using hnsw (embedding extensions.vector_cosine_ops);

alter table public.portfolio_knowledge enable row level security;
revoke all on public.portfolio_knowledge from anon, authenticated;
grant all on public.portfolio_knowledge to service_role;

create or replace function public.match_portfolio_knowledge(
  query_embedding extensions.vector(768),
  match_count integer default 5,
  match_threshold real default 0.32
)
returns table (
  id text,
  source_type text,
  title text,
  content text,
  source_path text,
  similarity real
)
language sql
stable
security invoker
set search_path = public, extensions
as $$
  select
    knowledge.id,
    knowledge.source_type,
    knowledge.title,
    knowledge.content,
    knowledge.source_path,
    (1 - (knowledge.embedding <=> query_embedding))::real as similarity
  from public.portfolio_knowledge as knowledge
  where 1 - (knowledge.embedding <=> query_embedding) >= match_threshold
  order by knowledge.embedding <=> query_embedding
  limit least(greatest(match_count, 1), 8);
$$;

revoke all on function public.match_portfolio_knowledge(extensions.vector, integer, real) from public, anon, authenticated;
grant execute on function public.match_portfolio_knowledge(extensions.vector, integer, real) to service_role;
