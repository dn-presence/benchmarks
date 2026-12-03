import type { ComponentProps } from 'react'
import { useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import {
  createNavigatorFactory,
  useNavigationBuilder,
  type DefaultNavigatorOptions,
  type NavigationProp,
  type NavigatorScreenParams,
  type ParamListBase,
  type TypedNavigator,
} from '@react-navigation/core'
import {
  StackActions,
  TabActions,
  TabRouter,
  type TabActionHelpers,
  type TabNavigationState,
  type TabRouterOptions,
} from '@react-navigation/routers'
import { Image, Keyboard, Text, View, useRootContext, useSafeAreaInsets, type ViewRef } from 'nitro-ui-renderer'
import type { ViewController } from 'nitro-ui-renderer/hybrids'
import { useCart } from './cart'
import { Pressable } from './components'
import { useTestId } from './native'
import { colors } from './theme'

// ---------------------------------------------------------------------------
// Route types

export type HomeRoutes = {
  Home: undefined
  Collection: { handle: string; title: string }
  Product: { handle: string }
}

export type SearchRoutes = {
  Search: undefined
  Product: { handle: string }
}

export type TabRoutes = {
  HomeTab: NavigatorScreenParams<HomeRoutes> | undefined
  SearchTab: NavigatorScreenParams<SearchRoutes> | undefined
  CartTab: undefined
}

// ---------------------------------------------------------------------------
// Custom bottom tab navigator with a React-drawn tab bar.
// Every visited tab stays mounted, so each tab keeps its own stack.

type TabImage = ComponentProps<typeof Image>['image']

export type TabOptions = {
  title: string
  icon: TabImage
  testId: string
  showsCartBadge?: boolean
}

type TabNavigatorProps = DefaultNavigatorOptions<
  ParamListBase,
  undefined,
  TabNavigationState<ParamListBase>,
  TabOptions,
  {},
  NavigationProp<ParamListBase>
> &
  TabRouterOptions

function TabPane({ active, children }: { active: boolean; children: ReactNode }) {
  const ref = useRef<ViewRef>(null)
  useLayoutEffect(() => {
    ref.current?.setHidden(!active)
  }, [active])
  return (
    <View ref={ref} layout={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} style={{ background: colors.background }}>
      {children}
    </View>
  )
}

function CartBadge() {
  const { cart } = useCart()
  const ref = useTestId('cart-badge')
  const count = cart?.totalQuantity ?? 0
  if (count <= 0) return null
  return (
    <View
      layout={{
        position: 'absolute',
        top: -1,
        left: 18,
        minWidth: 18,
        height: 18,
        paddingHorizontal: 5,
        alignItems: 'center',
        justifyContent: 'center',
      }}
      style={{ background: colors.sale, cornerRadius: 9 }}
    >
      <Text ref={ref} fontSize={11} fontWeight="bold" color={colors.white} numberOfLines={1}>
        {String(count)}
      </Text>
    </View>
  )
}

function TabButton({ options, active, onPress }: { options: TabOptions; active: boolean; onPress: () => void }) {
  const color = active ? colors.text : colors.textMuted
  return (
    <Pressable
      testId={options.testId}
      onPress={onPress}
      layout={{ flex: 1, height: 49, alignItems: 'center', justifyContent: 'center', gap: 2 }}
    >
      <View layout={{ width: 24, height: 24 }}>
        <Image image={options.icon} resizeMode="contain" layout={{ width: 24, height: 24 }} style={{ tintColor: color }} />
        {options.showsCartBadge === true ? <CartBadge /> : null}
      </View>
      <Text
        fontSize={11}
        fontWeight={active ? 'semibold' : 'medium'}
        color={color}
        textAlign="center"
        numberOfLines={1}
        layout={{ alignSelf: 'stretch' }}
      >
        {options.title}
      </Text>
    </Pressable>
  )
}

function BottomTabNavigator(props: TabNavigatorProps) {
  const { state, navigation, descriptors, render } = useNavigationBuilder<
    TabNavigationState<ParamListBase>,
    TabRouterOptions,
    TabActionHelpers<ParamListBase>,
    TabOptions,
    {}
  >(TabRouter, props)
  const insets = useSafeAreaInsets()
  const focused = state.routes[state.index]
  const [loaded, setLoaded] = useState<string[]>(focused === undefined ? [] : [focused.key])
  if (focused !== undefined && !loaded.includes(focused.key)) {
    setLoaded([...loaded, focused.key])
  }

  const nested = focused?.state
  const top = nested?.routes[nested.index ?? nested.routes.length - 1]
  const tabBarHidden = top?.name === 'Product'

  const panes = state.routes.map((route, index) => {
    const descriptor = descriptors[route.key]
    if (descriptor === undefined || !loaded.includes(route.key)) return null
    return (
      <TabPane key={route.key} active={index === state.index}>
        {descriptor.render()}
      </TabPane>
    )
  })

  const buttons = state.routes.map((route, index) => {
    const descriptor = descriptors[route.key]
    if (descriptor === undefined) return null
    const onPress = () => {
      // The hidden Search tab would otherwise keep the keyboard over the next tab.
      Keyboard.dismiss({ animated: false }).catch(() => undefined)
      navigation.dispatch({ ...TabActions.jumpTo(route.name), target: state.key })
    }
    return <TabButton key={route.key} options={descriptor.options} active={index === state.index} onPress={onPress} />
  })

  return render(
    <View layout={{ flex: 1 }} style={{ background: colors.background }}>
      <View layout={{ flex: 1 }}>{panes}</View>
      {tabBarHidden ? null : <View layout={{ height: 1 }} style={{ background: colors.border }} />}
      {tabBarHidden ? null : (
        <View
          layout={{ flexDirection: 'row', paddingBottom: insets.bottom, paddingLeft: insets.left, paddingRight: insets.right }}
          style={{ background: colors.background }}
        >
          {buttons}
        </View>
      )}
    </View>,
  )
}

type TabTypeBag<ParamList extends ParamListBase> = {
  ParamList: ParamList
  NavigatorID: undefined
  State: TabNavigationState<ParamList>
  ScreenOptions: TabOptions
  EventMap: {}
  NavigationList: { [RouteName in keyof ParamList]: NavigationProp<ParamList, RouteName> }
  Navigator: typeof BottomTabNavigator
}

export const createTabNavigator: <ParamList extends ParamListBase>() => TypedNavigator<TabTypeBag<ParamList>> =
  createNavigatorFactory(BottomTabNavigator)

// ---------------------------------------------------------------------------

type AnyNavigation = { dispatch: (action: ReturnType<typeof StackActions.push>) => void }

/** Pushes a Product screen onto the current tab's stack. */
export function openProduct(navigation: AnyNavigation, handle: string) {
  Keyboard.dismiss({ animated: false }).catch(() => undefined)
  navigation.dispatch(StackActions.push('Product', { handle }))
}

/** The current screen controller's content size (as nitro-ui-navigation does internally). */
export function useScreenSize() {
  const controller: ViewController = useRootContext()
  const store = useMemo(() => {
    const view = controller.view
    const initial = view.getFrame()
    let snapshot = { width: initial.width, height: initial.height }
    return {
      getSnapshot: () => {
        const frame = view.getFrame()
        if (frame.width === snapshot.width && frame.height === snapshot.height) return snapshot
        snapshot = { width: frame.width, height: frame.height }
        return snapshot
      },
      subscribe: (onChange: () => void) => {
        const subscription = controller.addOnSizeChangedListener(onChange)
        return subscription.remove
      },
    }
  }, [controller])
  return useSyncExternalStore(store.subscribe, store.getSnapshot)
}
