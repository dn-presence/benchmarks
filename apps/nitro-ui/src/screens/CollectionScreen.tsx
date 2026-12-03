import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createListDataSource, List, Text, View, useSafeAreaInsets, type ListRenderers } from 'nitro-ui-renderer'
import { useNavigation } from 'nitro-ui-navigation'
import { api, type PageInfo, type ProductCardData, type SortKey } from '../api'
import { BackButton, ErrorState, LoadingFooter, Pressable, ProductCard, SkeletonBox } from '../components'
import { useNearEndList } from '../native'
import { openProduct } from '../navigation'
import { colors } from '../theme'

type SortId = 'featured' | 'best-selling' | 'price-asc' | 'price-desc'

const SORTS: { id: SortId; label: string; sortKey: SortKey; reverse: boolean }[] = [
  { id: 'featured', label: 'Featured', sortKey: 'COLLECTION_DEFAULT', reverse: false },
  { id: 'best-selling', label: 'Best selling', sortKey: 'BEST_SELLING', reverse: false },
  { id: 'price-asc', label: 'Price: low to high', sortKey: 'PRICE', reverse: false },
  { id: 'price-desc', label: 'Price: high to low', sortKey: 'PRICE', reverse: true },
]

type SortRows = { sort: { id: SortId; label: string; selected: boolean } }

export type GridRows = {
  pair: { left: ProductCardData; right: ProductCardData | undefined; index: number }
  footer: { loading: true }
}

type Navigation = { goBack: () => void; dispatch: Parameters<typeof openProduct>[0]['dispatch'] }

/** Builds 2-column rows (one recycled cell per row) plus an optional loading footer. */
export function buildGridRows(products: ProductCardData[], loadingMore: boolean) {
  const rows: ({ type: 'pair'; key: string; data: GridRows['pair'] } | { type: 'footer'; key: string; data: GridRows['footer'] })[] = []
  for (let index = 0; index < products.length; index += 2) {
    const left = products[index]
    if (left === undefined) continue
    rows.push({ type: 'pair', key: `${index}-${left.id}`, data: { left, right: products[index + 1], index } })
  }
  if (loadingMore) rows.push({ type: 'footer', key: 'footer', data: { loading: true } })
  return rows
}

export const gridEquality = {
  pair: (a: { data: GridRows['pair'] }, b: { data: GridRows['pair'] }) =>
    a.data.left.id === b.data.left.id && a.data.right?.id === b.data.right?.id && a.data.index === b.data.index,
  footer: () => true,
}

function GridSkeleton() {
  const cell = (
    <View layout={{ flex: 1, gap: 8 }}>
      <SkeletonBox layout={{ width: '100%', aspectRatio: 3 / 4 }} />
      <SkeletonBox width="80%" height={14} radius={4} />
      <SkeletonBox width="40%" height={14} radius={4} />
    </View>
  )
  return (
    <View layout={{ paddingHorizontal: 16, gap: 20 }}>
      <View layout={{ flexDirection: 'row', gap: 12 }}>
        {cell}
        {cell}
      </View>
      <View layout={{ flexDirection: 'row', gap: 12 }}>
        {cell}
        {cell}
      </View>
    </View>
  )
}

type Page = { products: ProductCardData[]; pageInfo: PageInfo }
type LoadState = { status: 'loading' } | { status: 'error' } | { status: 'ready' }

export function CollectionScreen({ route }: { route: { params: { handle: string; title: string } } }) {
  const { handle, title } = route.params
  const navigation = useNavigation() as unknown as Navigation
  const insets = useSafeAreaInsets()
  const [sort, setSort] = useState<SortId>('featured')
  const [description, setDescription] = useState('')
  const [state, setState] = useState<LoadState>({ status: 'loading' })
  const [page, setPage] = useState<Page>({ products: [], pageInfo: { hasNextPage: false, endCursor: null } })
  const [loadingMore, setLoadingMore] = useState(false)
  const generation = useRef(0)
  const loadingMoreRef = useRef(false)

  const sortConfig = SORTS.find((item) => item.id === sort) ?? SORTS[0]!

  const loadFirstPage = useCallback(() => {
    generation.current += 1
    const current = generation.current
    loadingMoreRef.current = false
    setLoadingMore(false)
    setState({ status: 'loading' })
    api
      .collectionProducts(handle, sortConfig.sortKey, sortConfig.reverse, null)
      .then((data) => {
        if (current !== generation.current) return
        const collection = data.collection
        if (collection === null) throw new Error('Collection not found')
        setDescription(collection.description)
        setPage({ products: collection.products.nodes, pageInfo: collection.products.pageInfo })
        setState({ status: 'ready' })
      })
      .catch(() => {
        if (current !== generation.current) return
        setState({ status: 'error' })
      })
  }, [handle, sortConfig.sortKey, sortConfig.reverse])

  useEffect(loadFirstPage, [loadFirstPage])

  const loadMore = useCallback(() => {
    if (state.status !== 'ready' || loadingMoreRef.current || !page.pageInfo.hasNextPage) return
    const current = generation.current
    loadingMoreRef.current = true
    setLoadingMore(true)
    api
      .collectionProducts(handle, sortConfig.sortKey, sortConfig.reverse, page.pageInfo.endCursor)
      .then((data) => {
        if (current !== generation.current) return
        const collection = data.collection
        if (collection === null) return
        setPage((previous) => ({
          products: [...previous.products, ...collection.products.nodes],
          pageInfo: collection.products.pageInfo,
        }))
      })
      .catch(() => undefined)
      .finally(() => {
        if (current !== generation.current) return
        loadingMoreRef.current = false
        setLoadingMore(false)
      })
  }, [state.status, page.pageInfo, handle, sortConfig.sortKey, sortConfig.reverse])

  // A fresh data source per sort order starts the grid at the top.
  const gridSource = useMemo(
    () => createListDataSource<GridRows>({ isContentEqualByType: gridEquality }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sort],
  )
  useEffect(() => {
    gridSource.replaceData(buildGridRows(page.products, loadingMore))
  }, [gridSource, page.products, loadingMore])

  const openProductCard = useCallback((product: ProductCardData) => openProduct(navigation, product.handle), [navigation])
  const gridRenderers = useMemo<ListRenderers<GridRows>>(
    () => ({
      pair: ({ item }) => (
        <View layout={{ flexDirection: 'row', gap: 12, paddingHorizontal: 16, paddingBottom: 20, alignItems: 'flex-start' }}>
          <ProductCard product={item.data.left} testId={`product-card-${item.data.index}`} onOpen={openProductCard} />
          {item.data.right !== undefined ? (
            <ProductCard product={item.data.right} testId={`product-card-${item.data.index + 1}`} onOpen={openProductCard} />
          ) : (
            <View layout={{ flex: 1 }} />
          )}
        </View>
      ),
      footer: () => <LoadingFooter />,
    }),
    [openProductCard],
  )

  const sortSource = useMemo(() => createListDataSource<SortRows>({}), [])
  useEffect(() => {
    sortSource.replaceData(
      SORTS.map((item) => ({ type: 'sort' as const, key: item.id, data: { id: item.id, label: item.label, selected: item.id === sort } })),
    )
  }, [sortSource, sort])
  const sortRenderers = useMemo<ListRenderers<SortRows>>(
    () => ({
      sort: ({ item }) => {
        const selected = item.data.selected
        return (
          <View layout={{ paddingRight: 8, height: 32 }}>
            <Pressable
              testId={`sort-${item.data.id}`}
              onPress={() => setSort(item.data.id)}
              layout={{ height: 32, paddingHorizontal: 12, borderWidth: 1, justifyContent: 'center' }}
              style={{
                background: selected ? colors.text : colors.white,
                borderColor: selected ? colors.text : colors.border,
                cornerRadius: 16,
              }}
            >
              <Text fontSize={13} fontWeight={selected ? 'semibold' : 'medium'} color={selected ? colors.white : colors.text} numberOfLines={1}>
                {item.data.label}
              </Text>
            </Pressable>
          </View>
        )
      },
    }),
    [],
  )

  const gridRef = useNearEndList('product-grid', loadMore)

  return (
    <View layout={{ flex: 1, paddingTop: insets.top }} style={{ background: colors.background }}>
      <View layout={{ height: 44, paddingHorizontal: 8, flexDirection: 'row', alignItems: 'center' }}>
        <BackButton onPress={() => navigation.goBack()} />
        <Text
          fontSize={17}
          fontWeight="semibold"
          color={colors.text}
          textAlign="center"
          numberOfLines={1}
          layout={{ flex: 1 }}
        >
          {title}
        </Text>
        <View layout={{ width: 44 }} />
      </View>
      {description.length > 0 ? (
        <View layout={{ paddingTop: 4, paddingHorizontal: 16 }}>
          <Text fontSize={14} lineHeight={20} color={colors.textMuted}>
            {description}
          </Text>
        </View>
      ) : null}
      <View layout={{ paddingVertical: 12 }}>
        <List
          horizontal
          dataSource={sortSource}
          renderers={sortRenderers}
          estimatedItemSize={120}
          contentPadding={{ left: 16, right: 8 }}
          showsHorizontalScrollIndicator={false}
          layout={{ height: 32, flex: 0 }}
        />
      </View>
      {state.status === 'error' ? <ErrorState onRetry={loadFirstPage} /> : null}
      {state.status === 'loading' ? <GridSkeleton /> : null}
      {state.status === 'ready' ? (
        <View key={sort} ref={gridRef} layout={{ flex: 1 }}>
          <List
            dataSource={gridSource}
            renderers={gridRenderers}
            estimatedItemSize={330}
            contentPadding={{ bottom: 4 }}
            layout={{ flex: 1 }}
          />
        </View>
      ) : null}
    </View>
  )
}
