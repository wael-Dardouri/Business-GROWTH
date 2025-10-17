import { useCallback, useEffect, useMemo, useState } from 'react';

const defaultState = {
  page: 1,
  limit: 10,
  query: '',
  extra: {},
};

export default function useList(fetcher, options = {}) {
  const { initialState = {}, autoLoad = true } = options;
  const mergedState = { ...defaultState, ...initialState };

  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [page, setPage] = useState(mergedState.page);
  const [limit, setLimit] = useState(mergedState.limit);
  const [query, setQueryState] = useState(mergedState.query);
  const [extra, setExtra] = useState(mergedState.extra);
  const [loading, setLoading] = useState(Boolean(autoLoad));
  const [error, setError] = useState(null);

  const params = useMemo(
    () => ({
      page,
      limit,
      q: query ? query.trim() : undefined,
      ...extra,
    }),
    [page, limit, query, extra]
  );

  const load = useCallback(
    async (override = {}) => {
      if (typeof fetcher !== 'function') {
        throw new Error('Fetcher function is required');
      }

      setLoading(true);
      setError(null);
      try {
        const result = await fetcher({ ...params, ...override });
        const nextItems = result?.items ?? [];
        const nextTotal = Number.isFinite(result?.total) ? result.total : nextItems.length;
        const nextPages = Number.isFinite(result?.pages) ? result.pages : Math.max(Math.ceil(nextTotal / limit), 1);

        setItems(nextItems);
        setTotal(nextTotal);
        setPages(nextPages);
        if (Number.isFinite(result?.page) && result.page !== page) {
          setPage(result.page);
        }
        if (Number.isFinite(result?.limit) && result.limit !== limit) {
          setLimit(result.limit);
        }

        return result;
      } catch (err) {
        setError(err);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [fetcher, params, limit, page]
  );

  useEffect(() => {
    if (!autoLoad) return;
    load().catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, limit, query, extra, autoLoad]);

  const setQuery = useCallback(
    (value) => {
      setPage(1);
      setQueryState(value);
    },
    [setPage]
  );

  const updateExtra = useCallback(
    (next) => {
      setPage(1);
      setExtra((prev) => ({ ...prev, ...next }));
    },
    [setPage]
  );

  return {
    items,
    total,
    pages,
    page,
    limit,
    loading,
    error,
    params,
    setPage,
    setLimit,
    setQuery,
    setFilters: updateExtra,
    refresh: () => load(),
    load,
  };
}
