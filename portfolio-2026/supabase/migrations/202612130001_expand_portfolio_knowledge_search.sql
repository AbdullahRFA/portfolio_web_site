create or replace function public.match_portfolio_knowledge(
  query_embedding extensions.vector(768),
  match_count integer default 16,
  match_threshold real default 0.3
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
  limit least(greatest(match_count, 1), 32);
$$;

revoke all on function public.match_portfolio_knowledge(extensions.vector, integer, real) from public, anon, authenticated;
grant execute on function public.match_portfolio_knowledge(extensions.vector, integer, real) to service_role;
