<script setup lang="ts">
import { ref } from "vue";

const message = ref("");
void import("./lazy").then(({ lazyMessage }) => {
    message.value = lazyMessage;
});
</script>

<template>
    <p>{{ message }}</p>
</template>
