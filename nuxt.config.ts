// https://nuxt.com/docs/api/configuration/nuxt-config
import { env } from 'node:process'

export default defineNuxtConfig({
  // Allow an isolated production build while the local dev service remains active.
  buildDir: env.NUXT_BUILD_DIR || '.nuxt',
  devtools: { enabled: true },
  ui: { fonts: false },

  modules: [
    '@nuxt/ui',
    '@nuxt/content',
    '@nuxt/image',
  ],

  css: ['~/assets/css/main.css'],

  experimental: { payloadExtraction: false },

  nitro: {
    prerender: {
      crawlLinks: true,
      routes: ['/'],
      failOnError: true,
    },
  },

  routeRules: {
    '/fullstack': { redirect: { to: '/backend', statusCode: 301 } },
    '/fullstack/**': { redirect: { to: '/backend/**', statusCode: 301 } },
    '/thinking': { redirect: { to: '/', statusCode: 301 } },
    '/recipes/tag/**': { redirect: { to: '/recipes', statusCode: 301 } },
  },

  content: {
    build: {
      markdown: {
        toc: { depth: 6 },
        highlight: {
          theme: {
            default: 'github-light',
            dark: 'github-dark',
          },
          langs: [
            'js', 'ts', 'jsx', 'tsx', 'vue', 'html', 'css', 'scss',
            'json', 'bash', 'shell', 'python', 'sql', 'yaml', 'markdown',
            'go', 'rust', 'java', 'cpp',
          ],
        },
      },
    },
  },

  colorMode: {
    classSuffix: '',
  },

  image: {
    quality: 80,
    format: ['webp'],
  },

  app: {
    head: {
      link: [
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,500;0,600;0,700;0,800;1,400;1,500&family=Inter:wght@300;400;500;600;700&display=swap' },
      ],
    },
  },

  compatibilityDate: '2025-01-01',
})
