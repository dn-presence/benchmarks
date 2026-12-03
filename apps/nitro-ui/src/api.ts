import { shopNative } from './native'
import type { Money } from './theme'

const DEFAULT_ENDPOINT = 'https://apparel-large-catalog.mock.shop/api'

let resolvedEndpoint: string | undefined

/** Resolved on the first request: SHOP_API_URL when set and non-empty, else the default. */
function endpoint(): string {
  if (resolvedEndpoint === undefined) {
    const override = shopNative.getApiUrlOverride()
    resolvedEndpoint = override.length > 0 ? override : DEFAULT_ENDPOINT
  }
  return resolvedEndpoint
}

// Operations copied verbatim from spec/storefront.graphql.
const PRODUCT_CARD = `fragment ProductCard on Product {
  id
  handle
  title
  featuredImage { url altText }
  priceRange { minVariantPrice { amount currencyCode } }
  compareAtPriceRange { minVariantPrice { amount currencyCode } }
}`

const CART_FIELDS = `fragment CartFields on Cart {
  id
  checkoutUrl
  totalQuantity
  cost { subtotalAmount { amount currencyCode } }
  lines(first: 100) {
    nodes {
      id
      quantity
      cost { totalAmount { amount currencyCode } }
      merchandise {
        ... on ProductVariant {
          id
          title
          image { url altText }
          product { handle title featuredImage { url altText } }
        }
      }
    }
  }
}`

const HOME = `query Home {
  collections(first: 20) {
    nodes { id handle title image { url altText } }
  }
  products(first: 10, sortKey: BEST_SELLING) {
    nodes { ...ProductCard }
  }
}

${PRODUCT_CARD}`

const COLLECTION_PRODUCTS = `query CollectionProducts($handle: String!, $first: Int!, $after: String, $sortKey: ProductCollectionSortKeys!, $reverse: Boolean!) {
  collection(handle: $handle) {
    id
    title
    description
    products(first: $first, after: $after, sortKey: $sortKey, reverse: $reverse) {
      pageInfo { hasNextPage endCursor }
      nodes { ...ProductCard }
    }
  }
}

${PRODUCT_CARD}`

const SEARCH = `query Search($query: String!, $first: Int!, $after: String) {
  search(query: $query, first: $first, after: $after, types: PRODUCT) {
    totalCount
    pageInfo { hasNextPage endCursor }
    nodes { ... on Product { ...ProductCard } }
  }
}

${PRODUCT_CARD}`

const PRODUCT = `query Product($handle: String!) {
  product(handle: $handle) {
    id
    handle
    title
    description
    images(first: 10) { nodes { url altText } }
    options { name optionValues { name } }
    variants(first: 100) {
      nodes {
        id
        title
        availableForSale
        selectedOptions { name value }
        price { amount currencyCode }
        compareAtPrice { amount currencyCode }
      }
    }
  }
  productRecommendations(productHandle: $handle) { ...ProductCard }
}

${PRODUCT_CARD}`

const CART_CREATE = `mutation CartCreate($lines: [CartLineInput!]!) {
  cartCreate(input: { lines: $lines }) {
    cart { ...CartFields }
    userErrors { field message }
  }
}

${CART_FIELDS}`

const CART_LINES_ADD = `mutation CartLinesAdd($cartId: ID!, $lines: [CartLineInput!]!) {
  cartLinesAdd(cartId: $cartId, lines: $lines) {
    cart { ...CartFields }
    userErrors { field message }
  }
}

${CART_FIELDS}`

const CART_LINES_UPDATE = `mutation CartLinesUpdate($cartId: ID!, $lines: [CartLineUpdateInput!]!) {
  cartLinesUpdate(cartId: $cartId, lines: $lines) {
    cart { ...CartFields }
    userErrors { field message }
  }
}

${CART_FIELDS}`

// ---------------------------------------------------------------------------
// Types

export type ImageRef = { url: string; altText: string | null }

export type ProductCardData = {
  id: string
  handle: string
  title: string
  featuredImage: ImageRef | null
  priceRange: { minVariantPrice: Money }
  compareAtPriceRange: { minVariantPrice: Money } | null
}

export type CollectionSummary = { id: string; handle: string; title: string; image: ImageRef | null }

export type HomeData = {
  collections: { nodes: CollectionSummary[] }
  products: { nodes: ProductCardData[] }
}

export type PageInfo = { hasNextPage: boolean; endCursor: string | null }

export type CollectionProductsData = {
  collection: {
    id: string
    title: string
    description: string
    products: { pageInfo: PageInfo; nodes: ProductCardData[] }
  } | null
}

export type SearchData = {
  search: { totalCount: number; pageInfo: PageInfo; nodes: (ProductCardData | Record<string, never>)[] }
}

export type Variant = {
  id: string
  title: string
  availableForSale: boolean
  selectedOptions: { name: string; value: string }[]
  price: Money
  compareAtPrice: Money | null
}

export type ProductData = {
  product: {
    id: string
    handle: string
    title: string
    description: string
    images: { nodes: ImageRef[] }
    options: { name: string; optionValues: { name: string }[] }[]
    variants: { nodes: Variant[] }
  } | null
  productRecommendations: ProductCardData[] | null
}

export type CartLine = {
  id: string
  quantity: number
  cost: { totalAmount: Money }
  merchandise: {
    id: string
    title: string
    image: ImageRef | null
    product: { handle: string; title: string; featuredImage: ImageRef | null }
  }
}

export type Cart = {
  id: string
  checkoutUrl: string
  totalQuantity: number
  cost: { subtotalAmount: Money }
  lines: { nodes: CartLine[] }
}

export type CartPayload = { cart: Cart | null; userErrors: { field: string[] | null; message: string }[] }

// ---------------------------------------------------------------------------
// Transport

async function request<T>(operationName: string, query: string, variables: Record<string, unknown>): Promise<T> {
  const response = await fetch(endpoint(), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ operationName, query, variables }),
  })
  if (response.ok === false) {
    throw new Error(`HTTP ${response.status}`)
  }
  const json = (await response.json()) as { data?: T | null; errors?: { message: string }[] }
  if (json.errors !== undefined && json.errors.length > 0) {
    throw new Error(json.errors[0]?.message ?? 'GraphQL error')
  }
  if (json.data === undefined || json.data === null) {
    throw new Error('Empty response')
  }
  return json.data
}

export type SortKey = 'COLLECTION_DEFAULT' | 'BEST_SELLING' | 'PRICE'

export const api = {
  home: () => request<HomeData>('Home', HOME, {}),
  collectionProducts: (handle: string, sortKey: SortKey, reverse: boolean, after: string | null) =>
    request<CollectionProductsData>('CollectionProducts', COLLECTION_PRODUCTS, {
      handle,
      first: 24,
      after,
      sortKey,
      reverse,
    }),
  search: (query: string, after: string | null) =>
    request<SearchData>('Search', SEARCH, { query, first: 24, after }),
  product: (handle: string) => request<ProductData>('Product', PRODUCT, { handle }),
  cartCreate: (merchandiseId: string, quantity: number) =>
    request<{ cartCreate: CartPayload }>('CartCreate', CART_CREATE, {
      lines: [{ merchandiseId, quantity }],
    }).then((data) => data.cartCreate),
  cartLinesAdd: (cartId: string, merchandiseId: string, quantity: number) =>
    request<{ cartLinesAdd: CartPayload }>('CartLinesAdd', CART_LINES_ADD, {
      cartId,
      lines: [{ merchandiseId, quantity }],
    }).then((data) => data.cartLinesAdd),
  cartLinesUpdate: (cartId: string, lineId: string, quantity: number) =>
    request<{ cartLinesUpdate: CartPayload }>('CartLinesUpdate', CART_LINES_UPDATE, {
      cartId,
      lines: [{ id: lineId, quantity }],
    }).then((data) => data.cartLinesUpdate),
}
