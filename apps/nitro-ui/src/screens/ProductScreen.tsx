import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  createListDataSource,
  Image,
  List,
  ScrollView,
  ScrollViewContent,
  Text,
  View,
  useSafeAreaInsets,
  type ListRenderers,
  type ViewSpec,
} from 'nitro-ui-renderer'
import { useNavigation } from 'nitro-ui-navigation'
import { api, type ImageRef, type ProductCardData, type ProductData, type Variant } from '../api'
import { addToCart, useCart } from '../cart'
import { ErrorState, Pressable, PriceRow, RemoteImage, SkeletonBox } from '../components'
import { shopNative } from '../native'
import { openProduct, useScreenSize } from '../navigation'
import { colors, formatMoney } from '../theme'
import backIcon from '../assets/icons/back.svg'

type Product = NonNullable<ProductData['product']>
type LoadState = { status: 'loading' } | { status: 'error' } | { status: 'ready'; product: Product; recommendations: ProductCardData[] }

type ImageRows = { image: { image: ImageRef } }
type RecRows = { rec: { product: ProductCardData } }

type Navigation = {
  goBack: () => void
  navigate: (name: 'CartTab') => void
  dispatch: Parameters<typeof openProduct>[0]['dispatch']
}

function initialVariant(product: Product): Variant | undefined {
  const variants = product.variants.nodes
  return variants.find((variant) => variant.availableForSale) ?? variants[0]
}

function visibleOptions(product: Product) {
  return product.options.filter(
    (option) => !(option.name === 'Title' && option.optionValues.length === 1 && option.optionValues[0]?.name === 'Default Title'),
  )
}

/** The variant whose selectedOptions match the current selection with `name` set to `value`. */
function variantFor(product: Product, current: Variant | undefined, name: string, value: string): Variant | undefined {
  const wanted = new Map<string, string>()
  for (const option of current?.selectedOptions ?? []) wanted.set(option.name, option.value)
  wanted.set(name, value)
  const variants = product.variants.nodes
  const exact = variants.find(
    (variant) =>
      variant.selectedOptions.length === wanted.size &&
      variant.selectedOptions.every((option) => wanted.get(option.name) === option.value),
  )
  if (exact !== undefined) return exact
  return variants.find((variant) => variant.selectedOptions.some((option) => option.name === name && option.value === value))
}

function RoundBackButton({ onPress, top }: { onPress: () => void; top: number }) {
  return (
    <Pressable
      testId="back"
      onPress={onPress}
      layout={{ position: 'absolute', top, left: 12, width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}
      style={{ background: colors.white, cornerRadius: 20 }}
    >
      <Image image={backIcon} resizeMode="contain" layout={{ width: 22, height: 22 }} style={{ tintColor: colors.text }} />
    </Pressable>
  )
}

function Carousel({ images, width }: { images: ImageRef[]; width: number }) {
  const [page, setPage] = useState(0)
  const height = Math.round((width * 4) / 3)
  const source = useMemo(() => {
    const data = createListDataSource<ImageRows>({ isContentEqualByType: { image: (a, b) => a.data.image.url === b.data.image.url } })
    data.replaceData(images.map((image, index) => ({ type: 'image' as const, key: `${index}-${image.url}`, width, data: { image } })))
    return data
  }, [images, width])
  const renderers = useMemo<ListRenderers<ImageRows>>(
    () => ({
      image: ({ item }) => <RemoteImage url={item.data.image.url} width={1080} radius={0} layout={{ width, height }} />,
    }),
    [width, height],
  )
  const ref = useCallback((view: ViewSpec | null) => {
    if (view === null) return
    shopNative.setTestId(view, 'product-carousel', true)
    shopNative.enablePaging(view, (next) => setPage(next))
  }, [])
  return (
    <View layout={{ width, height }} style={{ background: colors.surface }}>
      {images.length > 0 ? (
        <View ref={ref} layout={{ width, height }}>
          <List
            horizontal
            dataSource={source}
            renderers={renderers}
            estimatedItemSize={width}
            showsHorizontalScrollIndicator={false}
            layout={{ width, height, flex: 0 }}
          />
        </View>
      ) : null}
      {images.length > 1 ? (
        <View
          layout={{ position: 'absolute', left: 0, right: 0, bottom: 12, flexDirection: 'row', justifyContent: 'center', gap: 4 }}
          isUserInteractionEnabled={false}
        >
          {images.map((image, index) => (
            <View key={`${index}-${image.url}`} layout={{ width: 24, height: 24, alignItems: 'center', justifyContent: 'center' }}>
              <View
                layout={{ width: 8, height: 8 }}
                style={{ background: index === page ? colors.text : colors.dotInactive, cornerRadius: 4 }}
              />
            </View>
          ))}
        </View>
      ) : null}
    </View>
  )
}

function OptionPill({ name, value, selected, onSelect }: { name: string; value: string; selected: boolean; onSelect: () => void }) {
  return (
    <Pressable
      testId={`option-${name}-${value}`}
      onPress={onSelect}
      layout={{ minWidth: 56, height: 44, paddingHorizontal: 16, borderWidth: selected ? 2 : 1, alignItems: 'center', justifyContent: 'center' }}
      style={{ background: colors.white, borderColor: selected ? colors.text : colors.border, cornerRadius: 12 }}
    >
      <Text fontSize={15} fontWeight={selected ? 'semibold' : 'medium'} color={colors.text} numberOfLines={1}>
        {value}
      </Text>
    </Pressable>
  )
}

function Recommendations({ products, onOpen }: { products: ProductCardData[]; onOpen: (product: ProductCardData) => void }) {
  const source = useMemo(() => {
    const data = createListDataSource<RecRows>({ isContentEqualByType: { rec: (a, b) => a.data.product.id === b.data.product.id } })
    data.replaceData(products.map((product) => ({ type: 'rec' as const, key: product.id, width: 152, data: { product } })))
    return data
  }, [products])
  const renderers = useMemo<ListRenderers<RecRows>>(
    () => ({
      rec: ({ item, index }) => (
        <View layout={{ width: 152, paddingRight: 12 }}>
          <Pressable testId={`recommendation-${index}`} onPress={() => onOpen(item.data.product)} layout={{ width: 140, gap: 6 }}>
            <RemoteImage url={item.data.product.featuredImage?.url} width={480} layout={{ width: 140, height: 187 }} />
            <Text fontSize={14} lineHeight={18} numberOfLines={2} color={colors.text}>
              {item.data.product.title}
            </Text>
            <Text fontSize={14} fontWeight="bold" color={colors.text}>
              {formatMoney(item.data.product.priceRange.minVariantPrice)}
            </Text>
          </Pressable>
        </View>
      ),
    }),
    [onOpen],
  )
  if (products.length === 0) return null
  return (
    <View layout={{ paddingTop: 32 }}>
      <Text fontSize={17} fontWeight="bold" color={colors.text} layout={{ paddingHorizontal: 16, marginBottom: 12 }}>
        You may also like
      </Text>
      <List
        horizontal
        dataSource={source}
        renderers={renderers}
        estimatedItemSize={152}
        contentPadding={{ left: 16, right: 4 }}
        showsHorizontalScrollIndicator={false}
        layout={{ height: 253, flex: 0 }}
      />
    </View>
  )
}

function ProductSkeleton({ width }: { width: number }) {
  return (
    <View>
      <SkeletonBox width={width} height={Math.round((width * 4) / 3)} radius={0} />
      <View layout={{ paddingTop: 20, paddingHorizontal: 16, gap: 10 }}>
        <SkeletonBox width="70%" height={22} radius={4} />
        <SkeletonBox width={90} height={20} radius={4} />
        <SkeletonBox width="100%" height={44} radius={12} layout={{ marginTop: 24 }} />
        <SkeletonBox width="100%" height={60} radius={4} layout={{ marginTop: 16 }} />
      </View>
    </View>
  )
}

function AddToCartBar({ variant, bottomInset, onAdded }: { variant: Variant | undefined; bottomInset: number; onAdded: () => void }) {
  const { busy } = useCart()
  const [inFlight, setInFlight] = useState(false)
  const disabled = inFlight || busy || variant === undefined
  const onPress = useCallback(() => {
    if (disabled || variant === undefined) return
    setInFlight(true)
    addToCart(variant.id)
      .then((ok) => {
        setInFlight(false)
        if (ok) onAdded()
      })
      .catch(() => setInFlight(false))
  }, [disabled, variant, onAdded])
  return (
    <View
      layout={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: 12, paddingHorizontal: 16, paddingBottom: Math.max(bottomInset, 12) }}
      style={{ background: colors.white }}
    >
      <View layout={{ position: 'absolute', top: 0, left: 0, right: 0, height: 1 }} style={{ background: colors.border }} />
      <Pressable
        testId="add-to-cart"
        onPress={onPress}
        enabled={!disabled}
        layout={{ height: 52, alignItems: 'center', justifyContent: 'center' }}
        style={{ background: colors.text, cornerRadius: 12, opacity: disabled ? 0.5 : 1 }}
      >
        <Text fontSize={16} fontWeight="semibold" color={colors.white}>
          {`Add to cart · ${formatMoney(variant?.price)}`}
        </Text>
      </Pressable>
    </View>
  )
}

export function ProductScreen({ route }: { route: { params: { handle: string } } }) {
  const { handle } = route.params
  const navigation = useNavigation() as unknown as Navigation
  const insets = useSafeAreaInsets()
  const size = useScreenSize()
  const width = size.width > 0 ? size.width : 390
  const [state, setState] = useState<LoadState>({ status: 'loading' })
  const [variantId, setVariantId] = useState<string | undefined>(undefined)

  const load = useCallback(() => {
    setState({ status: 'loading' })
    api
      .product(handle)
      .then((data) => {
        if (data.product === null) throw new Error('Product not found')
        setVariantId(initialVariant(data.product)?.id)
        setState({ status: 'ready', product: data.product, recommendations: data.productRecommendations ?? [] })
      })
      .catch(() => setState({ status: 'error' }))
  }, [handle])
  useEffect(load, [load])

  const goBack = useCallback(() => navigation.goBack(), [navigation])
  const openRecommendation = useCallback((product: ProductCardData) => openProduct(navigation, product.handle), [navigation])
  const onAdded = useCallback(() => {
    navigation.navigate('CartTab')
  }, [navigation])

  if (state.status !== 'ready') {
    return (
      <View layout={{ flex: 1 }} style={{ background: colors.background }}>
        {state.status === 'loading' ? (
          <ProductSkeleton width={width} />
        ) : (
          <View layout={{ flex: 1, paddingTop: insets.top + 44 }}>
            <ErrorState onRetry={load} />
          </View>
        )}
        <RoundBackButton onPress={goBack} top={insets.top} />
      </View>
    )
  }

  const { product, recommendations } = state
  const variant = product.variants.nodes.find((item) => item.id === variantId) ?? initialVariant(product)
  const options = visibleOptions(product)
  const selected = new Map<string, string>()
  for (const option of variant?.selectedOptions ?? []) selected.set(option.name, option.value)

  return (
    <View layout={{ flex: 1 }} style={{ background: colors.background }}>
      <ScrollView contentInsetAdjustmentBehavior="never" showsVerticalScrollIndicator={false} layout={{ flex: 1 }}>
        <ScrollViewContent layout={{ paddingBottom: 12 + 52 + Math.max(insets.bottom, 12) + 24 }}>
          <Carousel images={product.images.nodes} width={width} />
          <View layout={{ paddingTop: 20, paddingHorizontal: 16, gap: 6 }}>
            <Text fontSize={22} lineHeight={28} fontWeight="bold" color={colors.text}>
              {product.title}
            </Text>
            <PriceRow price={variant?.price} compareAt={variant?.compareAtPrice} fontSize={20} compareFontSize={15} />
          </View>
          {options.map((option) => (
            <View key={option.name} layout={{ marginTop: 24, paddingHorizontal: 16 }}>
              <View layout={{ flexDirection: 'row', paddingBottom: 12 }}>
                <Text fontSize={15} fontWeight="semibold" color={colors.text}>
                  {`${option.name}: `}
                </Text>
                <Text fontSize={15} color={colors.textMuted}>
                  {selected.get(option.name) ?? ''}
                </Text>
              </View>
              <View layout={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {option.optionValues.map((value) => (
                  <OptionPill
                    key={value.name}
                    name={option.name}
                    value={value.name}
                    selected={selected.get(option.name) === value.name}
                    onSelect={() => setVariantId(variantFor(product, variant, option.name, value.name)?.id ?? variantId)}
                  />
                ))}
              </View>
            </View>
          ))}
          <View layout={{ paddingTop: 24, paddingHorizontal: 16 }}>
            <Text fontSize={15} fontWeight="semibold" color={colors.text} layout={{ marginBottom: 8 }}>
              Description
            </Text>
            <Text fontSize={15} lineHeight={22} color={colors.body}>
              {product.description}
            </Text>
          </View>
          <Recommendations products={recommendations} onOpen={openRecommendation} />
        </ScrollViewContent>
      </ScrollView>
      <RoundBackButton onPress={goBack} top={insets.top} />
      <AddToCartBar variant={variant} bottomInset={insets.bottom} onAdded={onAdded} />
    </View>
  )
}
