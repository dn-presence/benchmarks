import type { ComponentProps } from 'react'
import { useMemo, type ReactNode } from 'react'
import { Image, TapGestureRecognizer, Text, View, type LayoutLength } from 'nitro-ui-renderer'
import type { ProductCardData } from './api'
import { remoteImage } from './images'
import { useTestId } from './native'
import { colors, formatMoney, isOnSale, type Money } from './theme'
import alertIcon from './assets/icons/alert.svg'
import backIcon from './assets/icons/back.svg'

/** Gesture array for a single tap; stable while `onTap` is stable. */
export function useTap(onTap: () => void) {
  return useMemo(() => {
    const recognizer = new TapGestureRecognizer()
    recognizer.onTap = () => onTap()
    return [recognizer]
  }, [onTap])
}

/** A tappable container with an optional accessibility identifier. */
export function Pressable({
  testId,
  onPress,
  layout,
  style,
  children,
  enabled = true,
}: {
  testId?: string
  onPress: () => void
  layout?: ComponentProps<typeof View>['layout']
  style?: ComponentProps<typeof View>['style']
  children?: ReactNode
  enabled?: boolean
}) {
  const gestures = useTap(onPress)
  const ref = useTestId(testId ?? '')
  return (
    <View
      ref={testId === undefined ? undefined : ref}
      layout={layout}
      style={style}
      gestureRecognizers={enabled ? gestures : undefined}
    >
      {children}
    </View>
  )
}

/** Text with a 1pt line through its middle. */
export function StrikeText({ text, fontSize, color }: { text: string; fontSize: number; color: string }) {
  return (
    <View layout={{ alignSelf: 'flex-start', justifyContent: 'center' }}>
      <Text fontSize={fontSize} color={color} numberOfLines={1}>
        {text}
      </Text>
      <View
        layout={{ position: 'absolute', left: 0, right: 0, top: '55%', height: 1 }}
        style={{ background: color }}
      />
    </View>
  )
}

/** Price, followed by the struck-through compare-at price when it is higher. */
export function PriceRow({
  price,
  compareAt,
  fontSize = 15,
  compareFontSize = 13,
}: {
  price: Money | null | undefined
  compareAt: Money | null | undefined
  fontSize?: number
  compareFontSize?: number
}) {
  const sale = isOnSale(price, compareAt)
  return (
    <View layout={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
      <Text fontSize={fontSize} fontWeight="bold" color={sale ? colors.sale : colors.text} numberOfLines={1}>
        {formatMoney(price)}
      </Text>
      {sale ? <StrikeText text={formatMoney(compareAt)} fontSize={compareFontSize} color={colors.textMuted} /> : null}
    </View>
  )
}

/** Remote image, aspect-fill, with the `surface` color until it loads. */
export function RemoteImage({
  url,
  width,
  layout,
  radius = 8,
}: {
  url: string | null | undefined
  width: number
  layout: ComponentProps<typeof Image>['layout']
  radius?: number
}) {
  const loader = remoteImage(url, width)
  return (
    <Image
      image={loader}
      recyclingKey={url ?? ''}
      resizeMode="cover"
      layout={{ overflow: 'hidden', ...layout }}
      style={{ background: colors.surface, cornerRadius: radius }}
    />
  )
}

/** Grid card used by Home best sellers and the Collection grid. */
export function ProductCard({
  product,
  testId,
  onOpen,
}: {
  product: ProductCardData
  testId: string
  onOpen: (product: ProductCardData) => void
}) {
  const open = useMemo(() => () => onOpen(product), [onOpen, product])
  return (
    <Pressable testId={testId} onPress={open} layout={{ flex: 1, flexDirection: 'column', gap: 8 }}>
      <RemoteImage url={product.featuredImage?.url} width={480} layout={{ width: '100%', aspectRatio: 3 / 4 }} />
      <Text fontSize={14} lineHeight={18} numberOfLines={2} color={colors.text}>
        {product.title}
      </Text>
      <PriceRow
        price={product.priceRange.minVariantPrice}
        compareAt={product.compareAtPriceRange?.minVariantPrice}
      />
    </Pressable>
  )
}

export function SkeletonBox({
  width,
  height,
  radius = 8,
  layout,
}: {
  width?: LayoutLength
  height?: LayoutLength
  radius?: number
  layout?: ComponentProps<typeof View>['layout']
}) {
  return <View layout={{ width, height, ...layout }} style={{ background: colors.skeleton, cornerRadius: radius }} />
}

/** "Couldn't load products" with a Retry button. */
export function ErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <View
      layout={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
        paddingHorizontal: 32,
        paddingBottom: 40,
      }}
    >
      <Image image={alertIcon} resizeMode="contain" layout={{ width: 48, height: 48 }} style={{ tintColor: colors.textMuted }} />
      <Text fontSize={17} fontWeight="bold" color={colors.text} textAlign="center">
        Couldn't load products
      </Text>
      <Text fontSize={15} lineHeight={22} color={colors.textMuted} textAlign="center">
        Check your connection and try again.
      </Text>
      <Pressable
        testId="error-retry"
        onPress={onRetry}
        layout={{
          marginTop: 8,
          height: 48,
          paddingHorizontal: 24,
          borderWidth: 1,
          justifyContent: 'center',
          alignItems: 'center',
        }}
        style={{ background: colors.white, borderColor: colors.text, cornerRadius: 12 }}
      >
        <Text fontSize={16} fontWeight="semibold" color={colors.text}>
          Retry
        </Text>
      </Pressable>
    </View>
  )
}

/** Small loading indicator shown at the end of a list while a page loads. */
export function LoadingFooter() {
  return (
    <View layout={{ height: 56, alignItems: 'center', justifyContent: 'center' }}>
      <Text fontSize={13} color={colors.textMuted}>
        Loading…
      </Text>
    </View>
  )
}

/** Navigation bar back chevron (44pt target). */
export function BackButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      testId="back"
      onPress={onPress}
      layout={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
    >
      <Image image={backIcon} resizeMode="contain" layout={{ width: 24, height: 24 }} style={{ tintColor: colors.text }} />
    </Pressable>
  )
}
