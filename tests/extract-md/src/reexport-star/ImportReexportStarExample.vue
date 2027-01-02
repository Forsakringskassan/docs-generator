<script setup lang="ts">
import { sum } from "./reexport-star";
</script>

<template>
    <p>{{ sum(1, 2) }}</p>
</template>
