<script setup lang="ts">
import { formatName } from "./reexport-transitive";
</script>

<template>
    <p>{{ formatName("john", "doe") }}</p>
</template>
