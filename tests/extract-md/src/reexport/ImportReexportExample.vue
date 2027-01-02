<script setup lang="ts">
import { greeting } from "./reexport";
</script>

<template>
    <p>{{ greeting("World") }}</p>
</template>
