<script setup lang="ts">
import type { CardProps } from "./card-props";

defineProps<CardProps>();
</script>

<template>
    <div>{{ title }}</div>
</template>
