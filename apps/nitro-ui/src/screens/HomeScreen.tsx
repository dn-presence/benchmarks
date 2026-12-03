import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  createListDataSource,
  List,
  ScrollView,
  ScrollViewContent,
  Text,
  View,
  useSafeAreaInsets,
  type ListRenderers,
} from 'nitro-ui-renderer'
import { useNavigation } from 'nitro-ui-navigation'
import { api, type CollectionSummary, type HomeData, type ProductCardData } from '../api'
import { ErrorState, Pressable, ProductCard, RemoteImage, SkeletonBox } from '../components'
import { logHomeReady, useTestId } from '../native'
import { openProduct } from '../navigation'
import { colors } from '../theme'

type LoadState = { status: 'loading' } | { status: 'error' } | { status: 'ready'; data: HomeData }

type ChipRows = { chip: { collection: CollectionSummary } }
type CardRows = { card: { collection: CollectionSummary } }

type HomeNavigation = {
  navigate: (name: 'Collection', params: { handle: string; title: string }) => void
  dispatch: Parameters<typeof openProduct>[0]['dispatch']
}

function Header() {
  return (
    <View layout={{ height: 44, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center' }}>
      <Text fontSize={22} fontWeight="bold" color={colors.text}>
        Everbloom
      </Text>
    </View>
  )
}

function HomeSkeleton() {
  return (
    <View>
      <View layout={{ flexDirection: 'row', gap: 8, paddingTop: 8, paddingBottom: 12, paddingHorizontal: 16 }}>
        <SkeletonBox width={52} height={36} radius={18} />
        <SkeletonBox width={110} height={36} radius={18} />
        <SkeletonBox width={96} height={36} radius={18} />
        <SkeletonBox width={80} height={36} radius={18} />
      </View>
      <SkeletonBox height={240} radius={12} layout={{ marginTop: 4, marginHorizontal: 16 }} />
      <View layout={{ paddingTop: 28, paddingHorizontal: 16, paddingBottom: 12 }}>
        <SkeletonBox width={120} height={18} radius={4} />
      </View>
      <View layout={{ flexDirection: 'row', gap: 12, paddingHorizontal: 16 }}>
        <SkeletonBox width={140} height={175} />
        <SkeletonBox width={140} height={175} />
        <SkeletonBox width={140} height={175} />
      </View>
    </View>
  )
}

function FeaturedBanner({ collection, onOpen }: { collection: CollectionSummary; onOpen: () => void }) {
  return (
    <Pressable
      testId="featured-collection"
      onPress={onOpen}
      layout={{ marginTop: 4, marginHorizontal: 16, height: 240, overflow: 'hidden' }}
      style={{ background: colors.surface, cornerRadius: 12 }}
    >
      <RemoteImage url={collection.image?.url} width={1080} radius={0} layout={{ width: '100%', height: '100%' }} />
      <View
        layout={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: 16, gap: 2 }}
        style={{ background: colors.bannerOverlay }}
      >
        <Text fontSize={12} fontWeight="semibold" color={colors.white}>
          FEATURED COLLECTION
        </Text>
        <Text fontSize={20} fontWeight="bold" color={colors.white}>
          {collection.title}
        </Text>
        <Text fontSize={14} color={colors.white}>
          Shop now
        </Text>
      </View>
    </Pressable>
  )
}

function HomeContent({ data, navigation }: { data: HomeData; navigation: HomeNavigation }) {
  const collections = data.collections.nodes
  const products = data.products.nodes
  const openCollection = useCallback(
    (collection: CollectionSummary) => navigation.navigate('Collection', { handle: collection.handle, title: collection.title }),
    [navigation],
  )
  const openProductCard = useCallback((product: ProductCardData) => openProduct(navigation, product.handle), [navigation])

  const chipSource = useMemo(() => {
    const source = createListDataSource<ChipRows>({
      isContentEqualByType: { chip: (a, b) => a.data.collection.id === b.data.collection.id },
    })
    source.replaceData(collections.map((collection) => ({ type: 'chip' as const, key: collection.id, data: { collection } })))
    return source
  }, [collections])

  const cardSource = useMemo(() => {
    const source = createListDataSource<CardRows>({
      isContentEqualByType: { card: (a, b) => a.data.collection.id === b.data.collection.id },
    })
    source.replaceData(
      collections.map((collection) => ({ type: 'card' as const, key: collection.id, width: 152, data: { collection } })),
    )
    return source
  }, [collections])

  const chipRenderers = useMemo<ListRenderers<ChipRows>>(
    () => ({
      chip: ({ item, index }) => (
        <View layout={{ paddingRight: 8, height: 36 }}>
          <Pressable
            testId={`collection-chip-${index}`}
            onPress={() => openCollection(item.data.collection)}
            layout={{ height: 36, paddingHorizontal: 14, justifyContent: 'center' }}
            style={{ background: colors.surface, cornerRadius: 18 }}
          >
            <Text fontSize={14} fontWeight="medium" color={colors.text} numberOfLines={1}>
              {item.data.collection.title}
            </Text>
          </Pressable>
        </View>
      ),
    }),
    [openCollection],
  )

  const cardRenderers = useMemo<ListRenderers<CardRows>>(
    () => ({
      card: ({ item, index }) => (
        <View layout={{ width: 152, paddingRight: 12 }}>
          <Pressable
            testId={`collection-card-${index}`}
            onPress={() => openCollection(item.data.collection)}
            layout={{ width: 140, gap: 8 }}
          >
            <RemoteImage url={item.data.collection.image?.url} width={480} layout={{ width: 140, height: 175 }} />
            <Text fontSize={14} fontWeight="semibold" lineHeight={18} numberOfLines={2} color={colors.text}>
              {item.data.collection.title}
            </Text>
          </Pressable>
        </View>
      ),
    }),
    [openCollection],
  )

  const featured = collections[0]
  const rows: ProductCardData[][] = []
  for (let index = 0; index < products.length; index += 2) rows.push(products.slice(index, index + 2))

  return (
    <View>
      <View layout={{ paddingTop: 8, paddingBottom: 12 }}>
        <List
          horizontal
          dataSource={chipSource}
          renderers={chipRenderers}
          estimatedItemSize={140}
          contentPadding={{ left: 16, right: 8 }}
          showsHorizontalScrollIndicator={false}
          layout={{ height: 36, flex: 0 }}
        />
      </View>
      {featured !== undefined ? <FeaturedBanner collection={featured} onOpen={() => openCollection(featured)} /> : null}
      <View layout={{ paddingTop: 28 }}>
        <View layout={{ paddingHorizontal: 16, paddingBottom: 12 }}>
          <Text fontSize={17} fontWeight="bold" color={colors.text}>
            Collections
          </Text>
        </View>
        <List
          horizontal
          dataSource={cardSource}
          renderers={cardRenderers}
          estimatedItemSize={152}
          contentPadding={{ left: 16, right: 4 }}
          showsHorizontalScrollIndicator={false}
          layout={{ height: 219, flex: 0 }}
        />
      </View>
      <View layout={{ paddingTop: 28, paddingHorizontal: 16 }}>
        <Text fontSize={17} fontWeight="bold" color={colors.text} layout={{ marginBottom: 12 }}>
          Best sellers
        </Text>
        <View layout={{ gap: 20 }}>
          {rows.map((row, rowIndex) => (
            <View key={row[0]?.id ?? rowIndex} layout={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
              {row.map((product, column) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  testId={`best-seller-${rowIndex * 2 + column}`}
                  onOpen={openProductCard}
                />
              ))}
              {row.length === 1 ? <View layout={{ flex: 1 }} /> : null}
            </View>
          ))}
        </View>
      </View>
    </View>
  )
}

export function HomeScreen() {
  const navigation = useNavigation() as unknown as HomeNavigation
  const insets = useSafeAreaInsets()
  const [state, setState] = useState<LoadState>({ status: 'loading' })
  const scrollRef = useTestId('home-scroll', true)

  const load = useCallback(() => {
    setState({ status: 'loading' })
    api
      .home()
      .then((data) => setState({ status: 'ready', data }))
      .catch(() => setState({ status: 'error' }))
  }, [])

  useEffect(load, [load])

  useEffect(() => {
    if (state.status === 'ready') logHomeReady()
  }, [state.status])

  if (state.status === 'error') {
    return (
      <View layout={{ flex: 1, paddingTop: insets.top }} style={{ background: colors.background }}>
        <Header />
        <ErrorState onRetry={load} />
      </View>
    )
  }

  return (
    <View ref={scrollRef} layout={{ flex: 1 }} style={{ background: colors.background }}>
      <ScrollView contentInsetAdjustmentBehavior="never" showsVerticalScrollIndicator={false} layout={{ flex: 1 }}>
        <ScrollViewContent layout={{ paddingTop: insets.top, paddingBottom: 24 }}>
          <Header />
          {state.status === 'ready' ? <HomeContent data={state.data} navigation={navigation} /> : <HomeSkeleton />}
        </ScrollViewContent>
      </ScrollView>
    </View>
  )
}
