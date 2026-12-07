<script setup lang="ts">
import type { Employee } from "./employee";

const employee: Employee = {
    firstName: "John",
    lastName: "Doe",
    employeeId: "1234",
};
</script>

<template>
    <p>{{ employee.employeeId }}</p>
</template>
