<script setup lang="ts">
interface Heading {
  id: string
  text: string
  children?: Heading[]
}

defineProps<{ links: Heading[] }>()
</script>

<template>
  <ul class="space-y-2">
    <li v-for="link in links" :key="link.id">
      <a :href="'#' + link.id">{{ link.text }}</a>
      <ArticleTocLinks
        v-if="link.children?.length"
        :links="link.children"
        class="mt-2 border-s border-stone-300 ps-2.5 text-[0.8125rem] dark:border-stone-700"
      />
    </li>
  </ul>
</template>