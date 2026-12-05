<script setup lang="ts">
import { type Foo } from "./foo";
import { useFoo } from "./use-foo";

const foo: Foo = useFoo();
</script>

<template>
    <p>Awesome Example!</p>
    <p>Hello {{ foo.name }}!</p>
</template>
