<script setup lang="ts">
import type { Person } from "./person";

const person: Person = { firstName: "John", lastName: "Doe" };
</script>

<template>
    <p>{{ person.firstName }} {{ person.lastName }}</p>
</template>
