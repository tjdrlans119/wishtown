import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import type { Code } from './data'
import { repository, localOwner } from './repository'
export function useCounts(enabled = true) {
  return useQuery({
    queryKey: ['counts', localOwner],
    enabled,
    queryFn: () => repository.counts(),
    refetchInterval: 12000,
  })
}
export function useWishes(code: Code | null) {
  return useInfiniteQuery({
    queryKey: ['wishes', localOwner, code],
    queryFn: ({ pageParam }) => repository.list(code, pageParam),
    initialPageParam: 0,
    getNextPageParam: (last, pages) => (last.length === 30 ? pages.length * 30 : undefined),
    refetchInterval: 15000,
  })
}
