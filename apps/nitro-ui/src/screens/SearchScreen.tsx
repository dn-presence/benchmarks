import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  createListDataSource,
  Image,
  List,
  Text,
  TextInput,
  View,
  useSafeAreaInsets,
  type ListRenderers,
  type TextInputRef,
} from 'nitro-ui-renderer'
import { useNavigation } from 'nitro-ui-navigation'
import { api, type PageInfo, type ProductCardData } from '../api'
import { ErrorState, LoadingFooter, Pressable, RemoteImage, SkeletonBox } from '../components'
import { useNearEndList, useTestId } from '../native'
import { openProduct } from '../navigation'
import { colors, formatMoney } from '../theme'
import searchIcon from '../assets/icons/search.svg'

type ResultRows = {
  result: { product: ProductCardData; index: number }
  footer: { loading: true }
}

type Results = { query: string; totalCount: number; products: ProductCardData[]; pageInfo: PageInfo }
type LoadState = { status: 'idle' } | { status: 'loading' } | { status: 'error' } | { status: 'ready' }

type Navigation = { dispatch: Parameters<typeof openProduct>[0]['dispatch'] }

function isProduct(node: ProductCardData | Record<string, never>): node is ProductCardData {
  return typeof (node as ProductCardData).id === 'string'
}

function ResultsSkeleton() {
  const row = (key: number) => (
    <View key={key} layout={{ flexDirection: 'row', gap: 12, alignItems: 'center', paddingVertical: 8, paddingHorizontal: 16 }}>
      <SkeletonBox width={64} height={85} />
      <View layout={{ flex: 1, gap: 8 }}>
        <SkeletonBox width="70%" height={15} radius={4} />
        <SkeletonBox width={70} height={15} radius={4} />
      </View>
    </View>
  )
  return <View layout={{ paddingTop: 4 }}>{[0, 1, 2, 3, 4].map(row)}</View>
}

export function SearchScreen() {
  const navigation = useNavigation() as unknown as Navigation
  const insets = useSafeAreaInsets()
  const [text, setText] = useState('')
  const [state, setState] = useState<LoadState>({ status: 'idle' })
  const [results, setResults] = useState<Results | undefined>(undefined)
  const [loadingMore, setLoadingMore] = useState(false)
  const currentQuery = useRef('')
  const loadingMoreRef = useRef(false)
  const inputRef = useTestId<TextInputRef>('search-input')

  const runSearch = useCallback((query: string) => {
    currentQuery.current = query
    loadingMoreRef.current = false
    setLoadingMore(false)
    setState({ status: 'loading' })
    api
      .search(query, null)
      .then((data) => {
        if (currentQuery.current !== query) return
        setResults({
          query,
          totalCount: data.search.totalCount,
          products: data.search.nodes.filter(isProduct),
          pageInfo: data.search.pageInfo,
        })
        setState({ status: 'ready' })
      })
      .catch(() => {
        if (currentQuery.current !== query) return
        setState({ status: 'error' })
      })
  }, [])

  // Send the query 300 ms after the user stops typing.
  useEffect(() => {
    const query = text.trim()
    if (query.length === 0) {
      currentQuery.current = ''
      setResults(undefined)
      setState({ status: 'idle' })
      return
    }
    const timer = setTimeout(() => runSearch(query), 300)
    return () => clearTimeout(timer)
  }, [text, runSearch])

  const loadMore = useCallback(() => {
    if (state.status !== 'ready' || results === undefined || loadingMoreRef.current || !results.pageInfo.hasNextPage) return
    const query = results.query
    loadingMoreRef.current = true
    setLoadingMore(true)
    api
      .search(query, results.pageInfo.endCursor)
      .then((data) => {
        if (currentQuery.current !== query) return
        setResults((previous) =>
          previous === undefined || previous.query !== query
            ? previous
            : {
                query,
                totalCount: data.search.totalCount,
                products: [...previous.products, ...data.search.nodes.filter(isProduct)],
                pageInfo: data.search.pageInfo,
              },
        )
      })
      .catch(() => undefined)
      .finally(() => {
        if (currentQuery.current !== query) return
        loadingMoreRef.current = false
        setLoadingMore(false)
      })
  }, [state.status, results])

  const resultsQuery = results?.query
  // A fresh source per query starts the list at the top.
  const source = useMemo(
    () =>
      createListDataSource<ResultRows>({
        isContentEqualByType: {
          result: (a, b) => a.data.product.id === b.data.product.id && a.data.index === b.data.index,
          footer: () => true,
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [resultsQuery],
  )
  useEffect(() => {
    const rows: Parameters<typeof source.replaceData>[0][number][] = (results?.products ?? []).map((product, index) => ({
      type: 'result' as const,
      key: `${index}-${product.id}`,
      data: { product, index },
    }))
    if (loadingMore) rows.push({ type: 'footer', key: 'footer', data: { loading: true } })
    source.replaceData(rows)
  }, [source, results, loadingMore])

  const openResult = useCallback((product: ProductCardData) => openProduct(navigation, product.handle), [navigation])
  const renderers = useMemo<ListRenderers<ResultRows>>(
    () => ({
      result: ({ item }) => (
        <Pressable
          testId={`search-result-${item.data.index}`}
          onPress={() => openResult(item.data.product)}
          layout={{ flexDirection: 'row', gap: 12, alignItems: 'center', paddingVertical: 8, paddingHorizontal: 16 }}
        >
          <RemoteImage url={item.data.product.featuredImage?.url} width={240} layout={{ width: 64, height: 85 }} />
          <View layout={{ flex: 1, gap: 4 }}>
            <Text fontSize={15} lineHeight={20} color={colors.text}>
              {item.data.product.title}
            </Text>
            <Text fontSize={15} fontWeight="bold" color={colors.text}>
              {formatMoney(item.data.product.priceRange.minVariantPrice)}
            </Text>
          </View>
        </Pressable>
      ),
      footer: () => <LoadingFooter />,
    }),
    [openResult],
  )

  const listRef = useNearEndList('search-results', loadMore)
  const retry = useCallback(() => runSearch(text.trim()), [runSearch, text])

  return (
    <View layout={{ flex: 1, paddingTop: insets.top }} style={{ background: colors.background }}>
      <View layout={{ paddingTop: 4, paddingHorizontal: 16, paddingBottom: 12 }}>
        <View
          layout={{ height: 44, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12 }}
          style={{ background: colors.surface, cornerRadius: 12 }}
        >
          <Image image={searchIcon} resizeMode="contain" layout={{ width: 20, height: 20 }} style={{ tintColor: colors.textMuted }} />
          <TextInput
            ref={inputRef}
            placeholder="Search products"
            onTextChanged={(change) => setText(change.text)}
            layout={{ flex: 1, height: 44 }}
          />
        </View>
      </View>
      {state.status === 'idle' ? (
        <View layout={{ paddingVertical: 48, paddingHorizontal: 32 }}>
          <Text fontSize={15} lineHeight={22} color={colors.textMuted} textAlign="center">
            Search across 995 products by name.
          </Text>
        </View>
      ) : null}
      {state.status === 'loading' ? <ResultsSkeleton /> : null}
      {state.status === 'error' ? <ErrorState onRetry={retry} /> : null}
      {state.status === 'ready' && results !== undefined ? (
        <View layout={{ flex: 1 }}>
          <Text fontSize={13} color={colors.textMuted} layout={{ paddingTop: 4, paddingHorizontal: 16, paddingBottom: 8 }}>
            {`${results.totalCount} results`}
          </Text>
          <View key={results.query} ref={listRef} layout={{ flex: 1 }}>
            <List dataSource={source} renderers={renderers} estimatedItemSize={101} layout={{ flex: 1 }} />
          </View>
        </View>
      ) : null}
    </View>
  )
}
