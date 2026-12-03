import { queryCollection } from '@nuxt/content/server'
import { CATEGORY_SLUGS } from '../../composables/useCategories'

const origin = 'https://blog.rainee.cyou'

export default defineEventHandler(async (event) => {
  const posts = await queryCollection(event, 'posts').select('path', 'draft').all()
  const paths = new Set([
    '/',
    '/about',
    ...CATEGORY_SLUGS.map(category => `/${category}`),
    ...posts.filter(post => !post.draft).map(post => post.path),
  ])

  const entries = [...paths].sort().map((path) => {
    const url = new URL(path, origin).href.replace(/&/g, '&amp;')
    return `  <url><loc>${url}</loc></url>`
  })

  setResponseHeader(event, 'Content-Type', 'application/xml; charset=utf-8')
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries,
    '</urlset>',
  ].join('\n')
})
