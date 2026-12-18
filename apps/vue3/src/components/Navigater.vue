<script setup lang="ts">
import { versions } from '@about-me/profile'
</script>

<template>
  <nav class="versions" aria-label="主页版本">
    <a :href="versions.html">
      <svg width="23" height="23" viewBox="0 0 24 24" aria-hidden="true">
        <path fill="#ff683b" d="M2 1h20l-2 20-8 2-8-2Z" />
        <path d="M17 6H7l.5 5h9l-.5 5-4 1-4-1-.2-2" fill="none" stroke="#fff" stroke-width="2.15" />
      </svg>
      HTML
    </a>
    <a :href="versions.react">
      <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" color="#1679cf">
        <g stroke="currentColor" fill="none" stroke-width="1.55">
          <ellipse cx="12" cy="12" rx="11" ry="4.3" />
          <ellipse cx="12" cy="12" rx="11" ry="4.3" transform="rotate(60 12 12)" />
          <ellipse cx="12" cy="12" rx="11" ry="4.3" transform="rotate(-60 12 12)" />
        </g>
        <circle cx="12" cy="12" r="2.2" fill="currentColor" />
      </svg>
      React
    </a>
    <span aria-current="page">
      <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M0 2h5l7 12L19 2h5L12 23Z" fill="#21c891" />
        <path d="M5 2h4l3 5 3-5h4l-7 12Z" fill="#29466a" />
      </svg>
      Vue3
    </span>
  </nav>
</template>
