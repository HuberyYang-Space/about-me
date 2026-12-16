<script setup lang="ts">
import { versions } from '@about-me/profile'
</script>

<template>
  <nav class="versions" flex="~ wrap" items-center font600 aria-label="主页版本">
    <span>Build with</span>
    <span class="group vue" aria-current="page">
      Vue
      <span left="50%" absolute bottom-6px h2px w40px translate-x--20px scale-x-0 group-hover:scale-x-100 bg="#42b883" />
    </span>
    <a class="react" :href="versions.react">to React</a>
    <a class="html" :href="versions.html">to Html</a>
  </nav>
</template>
