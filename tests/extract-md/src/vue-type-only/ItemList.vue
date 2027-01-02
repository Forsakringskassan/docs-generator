<script setup lang="ts">
import type { Item } from "./item";

const items: Item[] = [
    { id: "1", label: "Lorem" },
    { id: "2", label: "Ipsum" },
];
</script>

<template>
    <ul>
        <li v-for="item in items" :key="item.id">{{ item.label }}</li>
    </ul>
</template>
