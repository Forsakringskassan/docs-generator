<script setup lang="ts">
import { shout } from "./shout";

defineProps<{ text: string }>();
</script>

<template>
    <div>{{ shout(text) }}</div>
</template>
