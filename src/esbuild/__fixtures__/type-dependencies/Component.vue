<script setup lang="ts">
import type { ViaVue } from "./via-vue";

const x: ViaVue = { v: "vue" };
</script>

<template>
    <p>{{ x.v }}</p>
</template>
