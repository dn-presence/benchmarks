import { createStackNavigator, NavigationContainer } from 'nitro-ui-navigation'
import { createTabNavigator, type HomeRoutes, type SearchRoutes, type TabRoutes } from './navigation'
import { HomeScreen } from './screens/HomeScreen'
import { CollectionScreen } from './screens/CollectionScreen'
import { ProductScreen } from './screens/ProductScreen'
import { SearchScreen } from './screens/SearchScreen'
import { CartScreen } from './screens/CartScreen'
import homeIcon from './assets/icons/home.svg'
import searchIcon from './assets/icons/search.svg'
import cartIcon from './assets/icons/cart.svg'

const HomeStack = createStackNavigator<HomeRoutes>()
const SearchStack = createStackNavigator<SearchRoutes>()
const Tabs = createTabNavigator<TabRoutes>()

const hiddenHeader = { headerShown: false }

function HomeTab() {
  return (
    <HomeStack.Navigator initialRouteName="Home" screenOptions={hiddenHeader}>
      <HomeStack.Screen name="Home" component={HomeScreen} />
      <HomeStack.Screen name="Collection" component={CollectionScreen} />
      <HomeStack.Screen name="Product" component={ProductScreen} />
    </HomeStack.Navigator>
  )
}

function SearchTab() {
  return (
    <SearchStack.Navigator initialRouteName="Search" screenOptions={hiddenHeader}>
      <SearchStack.Screen name="Search" component={SearchScreen} />
      <SearchStack.Screen name="Product" component={ProductScreen} />
    </SearchStack.Navigator>
  )
}

export function App() {
  return (
    <NavigationContainer>
      <Tabs.Navigator initialRouteName="HomeTab">
        <Tabs.Screen name="HomeTab" component={HomeTab} options={{ title: 'Home', icon: homeIcon, testId: 'tab-home' }} />
        <Tabs.Screen
          name="SearchTab"
          component={SearchTab}
          options={{ title: 'Search', icon: searchIcon, testId: 'tab-search' }}
        />
        <Tabs.Screen
          name="CartTab"
          component={CartScreen}
          options={{ title: 'Cart', icon: cartIcon, testId: 'tab-cart', showsCartBadge: true }}
        />
      </Tabs.Navigator>
    </NavigationContainer>
  )
}
