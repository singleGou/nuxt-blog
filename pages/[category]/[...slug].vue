<script setup lang="ts">
import { queryCollection } from '#imports'
import { useCategories } from '~/composables/useCategories'
import { getTopicBySlug, getTopicPath } from '~/composables/useTopics'
import type { PostsCollectionItem, ArchivesCollectionItem } from '@nuxt/content'

const route = useRoute()
const { getCategoryBySlug } = useCategories()

const categorySlug = computed(() => route.params.category as string)
const slugParts = computed(() => {
  const s = route.params.slug
  return Array.isArray(s) ? s : [s]
})
const contentPath = computed(() => `/${categorySlug.value}/${slugParts.value.join('/')}`)

const { data: post } = await useAsyncData<PostsCollectionItem | ArchivesCollectionItem | null>(`post-${contentPath.value}`, async () =>
  categorySlug.value === 'recipes'
    ? queryCollection('archives').path(contentPath.value).first()
    : queryCollection('posts').path(contentPath.value).first(),
)

if (!post.value || post.value.draft) {
  throw createError({ statusCode: 404, statusMessage: '文章不存在' })
}

const category = computed(() => getCategoryBySlug(post.value?.category ?? '') ?? (
  categorySlug.value === 'recipes'
    ? { name: '旧文归档', icon: 'i-heroicons-archive-box' }
    : undefined
))
const topic = computed(() => post.value && post.value.category !== 'recipes'
  ? getTopicBySlug(post.value.category, post.value.topic)
  : undefined)

const sections = computed(() => post.value?.body.toc?.links ?? [])

const wideDirectory = ref(false)
let directoryViewport: MediaQueryList | undefined

function updateDirectoryViewport() {
  wideDirectory.value = directoryViewport?.matches ?? false
}

onMounted(() => {
  directoryViewport = window.matchMedia('(min-width: 1440px)')
  updateDirectoryViewport()
  directoryViewport.addEventListener('change', updateDirectoryViewport)
})

onBeforeUnmount(() => directoryViewport?.removeEventListener('change', updateDirectoryViewport))

const formattedDate = computed(() => {
  if (!post.value?.date) return ''
  return new Date(post.value.date).toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
})

function goToTag(tag: string) {
  navigateTo(categorySlug.value === 'recipes' ? '/recipes' : `/${categorySlug.value}/tag/${encodeURIComponent(tag)}`)
}

useSeoMeta({
  title: computed(() => `${post.value?.title ?? ''} - HYY Blog`),
  description: computed(() => post.value?.description ?? ''),
  ogTitle: computed(() => post.value?.title ?? ''),
  ogDescription: computed(() => post.value?.description ?? ''),
  ogImage: computed(() => post.value?.cover ?? ''),
})
</script>

<template>
  <div v-if="post" class="max-w-4xl mx-auto px-4 sm:px-6 py-10">
    <!-- Breadcrumb -->
    <nav class="flex items-center gap-2 text-sm text-stone-500 dark:text-stone-400 mb-8">
      <NuxtLink to="/" class="hover:text-forest dark:hover:text-forest-mist transition-colors">首页</NuxtLink>
      <UIcon name="i-heroicons-chevron-right" class="size-4 shrink-0" />
      <NuxtLink
        v-if="category"
        :to="`/${categorySlug}`"
        class="hover:text-forest dark:hover:text-forest-mist transition-colors"
      >
        {{ category.name }}
      </NuxtLink>
      <UIcon name="i-heroicons-chevron-right" class="size-4 shrink-0" />
      <template v-if="topic">
        <NuxtLink :to="getTopicPath(categorySlug, topic.slug)" class="hover:text-forest dark:hover:text-forest-mist">{{ topic.name }}</NuxtLink>
        <UIcon name="i-heroicons-chevron-right" class="size-4 shrink-0" />
      </template>
      <span class="text-stone-900 dark:text-white font-medium truncate">{{ post.title }}</span>
    </nav>

    <!-- Article header -->
    <header class="mb-10">
      <!-- Category badge -->
      <div class="flex items-center gap-3 mb-4">
        <span
          v-if="category"
          class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium bg-forest text-white dark:bg-[#b9d0ba] dark:text-forest-dark"
        >
          <UIcon :name="category.icon" class="size-4" />
          {{ category.name }}
        </span>
        <time class="text-sm text-stone-400 dark:text-stone-500">{{ formattedDate }}</time>
      </div>

      <!-- Title -->
      <h1 class="text-balance text-3xl sm:text-4xl font-extrabold text-stone-900 dark:text-white leading-tight mb-4">
        {{ post.title }}
      </h1>

      <!-- Description -->
      <p v-if="post.description" class="text-lg text-stone-500 dark:text-stone-400 leading-relaxed mb-6">
        {{ post.description }}
      </p>

      <!-- Tags -->
      <div v-if="post.tags?.length" class="flex flex-wrap gap-2">
        <button
          v-for="tag in post.tags"
          :key="tag"
          class="px-2.5 py-1 tag-chip tag-chip-link rounded-lg text-sm transition-colors"
          @click="goToTag(tag)"
        >
          #{{ tag }}
        </button>
      </div>
    </header>

    <!-- Divider -->
    <hr class="border-stone-200 dark:border-stone-800 mb-10" />

    <div class="relative">
      <aside v-if="sections.length >= 3 || sections.some(section => section.children?.length)" class="article-contents">
        <nav aria-label="文章目录">
          <p v-if="wideDirectory" class="font-semibold">本文目录</p>
          <details :open="wideDirectory" class="mb-6">
            <summary v-show="!wideDirectory" class="cursor-pointer font-medium text-forest dark:text-forest-mist">本文目录</summary>
            <ArticleTocLinks :links="sections" class="mt-3 space-y-2 min-[1440px]:border-s min-[1440px]:border-stone-300 min-[1440px]:ps-4 dark:min-[1440px]:border-stone-700" />
          </details>
        </nav>
      </aside>
      <article class="prose article-body max-w-none">
        <ContentRenderer :value="post" />
      </article>
    </div>
    <!-- Back button -->
    <div class="mt-16 pt-8 border-t border-stone-200 dark:border-stone-800">
      <UButton
        :to="`/${categorySlug}`"
        variant="outline"
        color="neutral"
        class="rounded-full"
      >
        <template #leading>
          <UIcon name="i-heroicons-arrow-left" class="size-4" />
        </template>
        返回{{ category?.name ?? '分类' }}
      </UButton>
    </div>
  </div>
</template>
