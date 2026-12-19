<script lang="ts">
import { defineComponent } from "vue";
import { capitalize } from "./capitalize";

export default defineComponent({
    methods: {
        capitalize,
    },
});
</script>

<template>
    <p>{{ capitalize("options api") }}</p>
</template>
