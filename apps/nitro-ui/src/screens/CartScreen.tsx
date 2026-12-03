import type { ComponentProps } from 'react'
import { useCallback } from 'react'
import { Image, ScrollView, ScrollViewContent, Text, View, useSafeAreaInsets } from 'nitro-ui-renderer'
import { useNavigation } from 'nitro-ui-navigation'
import type { CartLine } from '../api'
import { updateLine, useCart } from '../cart'
import { Pressable, RemoteImage } from '../components'
import { shopNative, useTestId } from '../native'
import { colors, formatMoney } from '../theme'
import cartLargeIcon from '../assets/icons/cart-large.svg'
import minusIcon from '../assets/icons/minus.svg'
import plusIcon from '../assets/icons/plus.svg'

type Navigation = { navigate: (name: 'HomeTab') => void }

function Header() {
  return (
    <View layout={{ height: 44, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center' }}>
      <Text fontSize={22} fontWeight="bold" color={colors.text}>
        Cart
      </Text>
    </View>
  )
}

function StepperButton({ testId, icon, onPress }: { testId: string; icon: ComponentProps<typeof Image>['image']; onPress: () => void }) {
  return (
    <Pressable testId={testId} onPress={onPress} layout={{ width: 36, height: 34, alignItems: 'center', justifyContent: 'center' }}>
      <Image image={icon} resizeMode="contain" layout={{ width: 16, height: 16 }} style={{ tintColor: colors.text }} />
    </Pressable>
  )
}

function Line({ line, index }: { line: CartLine; index: number }) {
  const ref = useTestId(`cart-line-${index}`)
  const variant = line.merchandise
  const imageUrl = variant.image?.url ?? variant.product.featuredImage?.url
  const decrement = useCallback(() => void updateLine(line.id, line.quantity - 1), [line.id, line.quantity])
  const increment = useCallback(() => void updateLine(line.id, line.quantity + 1), [line.id, line.quantity])
  return (
    <View ref={ref} layout={{ flexDirection: 'row', gap: 12, paddingVertical: 16 }}>
      <RemoteImage url={imageUrl} width={240} layout={{ width: 80, height: 107 }} />
      <View layout={{ flex: 1, gap: 4 }}>
        <Text fontSize={15} lineHeight={20} fontWeight="semibold" color={colors.text}>
          {variant.product.title}
        </Text>
        {variant.title !== 'Default Title' ? (
          <Text fontSize={13} color={colors.textMuted}>
            {variant.title}
          </Text>
        ) : null}
        <View layout={{ flex: 1 }} />
        <View layout={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View
            layout={{ flexDirection: 'row', alignItems: 'center', height: 36, borderWidth: 1 }}
            style={{ borderColor: colors.border, cornerRadius: 12 }}
          >
            <StepperButton testId={`qty-dec-${index}`} icon={minusIcon} onPress={decrement} />
            <Text fontSize={15} fontWeight="semibold" color={colors.text} textAlign="center" layout={{ minWidth: 24 }}>
              {String(line.quantity)}
            </Text>
            <StepperButton testId={`qty-inc-${index}`} icon={plusIcon} onPress={increment} />
          </View>
          <Text fontSize={15} fontWeight="bold" color={colors.text}>
            {formatMoney(line.cost.totalAmount)}
          </Text>
        </View>
      </View>
    </View>
  )
}

function EmptyCart({ onStart }: { onStart: () => void }) {
  return (
    <View layout={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, paddingHorizontal: 32, paddingBottom: 40 }}>
      <Image image={cartLargeIcon} resizeMode="contain" layout={{ width: 48, height: 48 }} style={{ tintColor: colors.textMuted }} />
      <Text fontSize={17} fontWeight="bold" color={colors.text} textAlign="center">
        Your cart is empty
      </Text>
      <Text fontSize={15} lineHeight={22} color={colors.textMuted} textAlign="center">
        Items you add will appear here.
      </Text>
      <Pressable
        onPress={onStart}
        layout={{ marginTop: 8, height: 48, paddingHorizontal: 24, alignItems: 'center', justifyContent: 'center' }}
        style={{ background: colors.text, cornerRadius: 12 }}
      >
        <Text fontSize={16} fontWeight="semibold" color={colors.white}>
          Start shopping
        </Text>
      </Pressable>
    </View>
  )
}

export function CartScreen() {
  const navigation = useNavigation() as unknown as Navigation
  const insets = useSafeAreaInsets()
  const { cart } = useCart()
  const subtotalRef = useTestId('cart-subtotal')
  const lines = cart?.lines.nodes ?? []
  const checkout = useCallback(() => {
    if (cart !== null) shopNative.openBrowser(cart.checkoutUrl)
  }, [cart])

  return (
    <View layout={{ flex: 1, paddingTop: insets.top }} style={{ background: colors.background }}>
      <Header />
      {lines.length === 0 || cart === null ? (
        <EmptyCart onStart={() => navigation.navigate('HomeTab')} />
      ) : (
        <View layout={{ flex: 1 }}>
          <ScrollView contentInsetAdjustmentBehavior="never" layout={{ flex: 1 }}>
            <ScrollViewContent layout={{ paddingHorizontal: 16 }}>
              {lines.map((line, index) => (
                <View key={line.id}>
                  <Line line={line} index={index} />
                  <View layout={{ height: 1 }} style={{ background: colors.border }} />
                </View>
              ))}
            </ScrollViewContent>
          </ScrollView>
          <View layout={{ height: 1 }} style={{ background: colors.border }} />
          <View layout={{ padding: 16, gap: 12 }} style={{ background: colors.white }}>
            <View layout={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <Text fontSize={15} color={colors.text}>
                Subtotal
              </Text>
              <Text ref={subtotalRef} fontSize={17} fontWeight="bold" color={colors.text}>
                {formatMoney(cart.cost.subtotalAmount)}
              </Text>
            </View>
            <Text fontSize={13} color={colors.textMuted}>
              Taxes and shipping are calculated at checkout.
            </Text>
            <Pressable
              testId="checkout"
              onPress={checkout}
              layout={{ height: 52, alignItems: 'center', justifyContent: 'center' }}
              style={{ background: colors.text, cornerRadius: 12 }}
            >
              <Text fontSize={16} fontWeight="semibold" color={colors.white}>
                Check out
              </Text>
            </Pressable>
          </View>
        </View>
      )}
    </View>
  )
}
